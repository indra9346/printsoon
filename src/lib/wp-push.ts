import { lookUp } from "./razorpay";
import "server-only";
import { and, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { STATUS } from "./config";
import { db } from "./db";
import { send, siteUrl } from "./mail";
import { clearCache } from "./queries";
import { coupons, orderItems, orders, products, settings, variations, productCategories, type OrderStatus } from "./schema";
import { BUSY, locked, picture, readProduct, syncProduct, webhookSecret, wpUrl } from "./sync";
import { convert, fingerprint } from "./woo";
import { token } from "./security";
import { wpKey } from "./wp-key";

/*
 This shop -> WordPress. Needs a WooCommerce key (see wp-key.ts); without one everything here is off.
 Work is marked "due" in the database first and only cleared after WordPress confirms, so nothing is lost when WordPress is down.
*/
export const canWrite = async () => !!(await wpKey());
/** down: WordPress itself is not usable now, so trying the next item is pointless. */
class WpError extends Error {
  status: number;
  down: boolean;
  constructor(m: string, status = 0, down = false) { super(m); this.status = status; this.down = down; }
}
async function wc<T>(method: "GET" | "POST" | "PUT", path: string, body?: unknown): Promise<T> {
  const k = await wpKey();
  if (!k) throw new WpError("WordPress is not connected for sending.", 0, true);
  const auth = Buffer.from(`${k.key}:${k.secret}`).toString("base64");
  let r: Response;
  try {
    r = await fetch(`${wpUrl()}/wp-json/wc/v3/${path}`, { method, cache: "no-store", redirect: "error", headers: { authorization: `Basic ${auth}`, ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(60_000) });
  } catch { throw new WpError("WordPress did not answer.", 0, true); }
  const j = (await r.json().catch(() => null)) as { message?: string } | null;
  if (r.status === 401 || r.status === 403) throw new WpError("WordPress refused the key. Press Connect to WordPress and approve again.", r.status, true);
  if (!r.ok || j === null) throw new WpError(`WordPress refused this (${r.status}): ${String(j?.message ?? "no reason given").replace(/<[^>]+>/g, "").slice(0, 200)}`, r.status, r.status >= 502 || r.status === 429);
  return j as T;
}
const say = (e: unknown) => (e instanceof WpError || (e instanceof Error && /^WordPress/.test(e.message)) ? e.message : (console.error("WordPress send", e), "Something went wrong while sending."));

export type PushLog = { at: string; text: string; ok: boolean }[];
export const getLog = async (): Promise<PushLog> => ((await db.select().from(settings).where(eq(settings.name, "wp_log")))[0]?.value as PushLog) ?? [];
async function log(text: string, ok = true) {
  const old = await getLog();
  // A send that keeps failing for the same reason is listed once.
  const value = [{ at: new Date().toISOString(), text, ok }, ...old.filter((x) => x.text !== text)].slice(0, 20);
  await db.insert(settings).values({ name: "wp_log", value }).onDuplicateKeyUpdate({ set: { value } });
}
const rs = (p: number) => (p / 100).toFixed(2);
const paise = (s: string | null | undefined) => Math.round(Number(s || 0) * 100);

/* ---------- Orders ---------- */
type WcOrder = { id: number; status: string; total: string; transaction_id: string; meta_data: { key: string; value: unknown }[] };
const OUT: Record<OrderStatus, string> = { awaiting_payment: "pending", confirmed: "processing", design_approval: "processing", printing: "processing", shipped: "processing", delivered: "completed", cancelled: "cancelled" };
const IN: Record<string, OrderStatus> = { pending: "awaiting_payment", "on-hold": "awaiting_payment", processing: "confirmed", completed: "delivered", cancelled: "cancelled", refunded: "cancelled", failed: "cancelled" };
let states: { at: number; map: Map<string, string>; names: Map<string, string> } | null = null;
const plain = (s: string) => s.toLowerCase().replace(/&amp;/g, "&").replace(/\b(and|&)\b/g, "").replace(/[^a-z]/g, "");
async function stateCode(name: string) {
  if (!states || Date.now() - states.at > 86400_000) {
    const c = await wc<{ states: { code: string; name: string }[] }>("GET", "data/countries/in");
    states = { at: Date.now(), map: new Map(c.states.map((s) => [plain(s.name), s.code])), names: new Map(c.states.map((s) => [s.code, s.name.replace(/&amp;/g, "&")])) };
  }
  return states.map.get(plain(name)) ?? name;
}
/** Shares the discount over the lines so WooCommerce's total is exactly this shop's total. */
export function shareDiscount(lines: number[], discount: number) {
  const sum = lines.reduce((a, b) => a + b, 0);
  let left = discount;
  return lines.map((l, i) => { const d = i === lines.length - 1 ? left : Math.min(left, Math.floor((discount * l) / (sum || 1))); left -= d; return l - d; });
}
async function createWcOrder(o: typeof orders.$inferSelect): Promise<WcOrder> {
  if (o.wpTried) {
    // An earlier try may have arrived although no answer came back. Look for it before sending again.
    const after = new Date(o.createdAt.getTime() - 86400_000).toISOString().slice(0, 19);
    for (let page = 1; ; page++) {
      const list = await wc<WcOrder[]>("GET", `orders?after=${after}&dates_are_gmt=true&order=asc&per_page=100&page=${page}`);
      const hit = list.find((x) => x.meta_data.some((m) => m.key === "_printsoon_order" && m.value === o.number));
      if (hit) return hit;
      if (list.length < 100) break;
    }
  }
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, o.id));
  const ids = items.map((i) => i.productId).filter((x) => x !== null);
  const [prods, vars] = ids.length ? await Promise.all([db.select({ id: products.id, wpId: products.wpId }).from(products).where(inArray(products.id, ids)), db.select().from(variations).where(and(inArray(variations.productId, ids), isNotNull(variations.wpId))).orderBy(variations.id)]) : [[], []];
  const net = shareDiscount(items.map((i) => i.total), o.discount);
  const [first, ...rest] = o.address.name.trim().split(/\s+/);
  const who = { first_name: first, last_name: rest.join(" "), address_1: o.address.line1, address_2: o.address.line2 ?? "", city: o.address.city, state: await stateCode(o.address.state), postcode: o.address.pincode, country: "IN", phone: o.phone };
  const link = `${siteUrl()}/admin/orders/${o.id}`;
  await db.update(orders).set({ wpTried: true }).where(eq(orders.id, o.id));
  return wc<WcOrder>("POST", "orders", {
    status: OUT[o.status], currency: "INR", created_via: "printsoon", billing: { ...who, email: o.email }, shipping: who, customer_note: o.note ?? "",
    payment_method: o.method === "razorpay" ? "razorpay" : "printsoon_later", payment_method_title: o.method === "razorpay" ? "Razorpay" : "Pay after design confirmation", ...(o.razorpayPayment ? { transaction_id: o.razorpayPayment } : {}),
    line_items: items.map((i, n) => {
      const wpId = prods.find((p) => p.id === i.productId)?.wpId;
      const v = vars.find((v) => v.productId === i.productId && Object.entries(v.attrs).every(([k, x]) => i.attrs[k] === undefined || i.attrs[k] === x));
      const meta = [...Object.entries(i.attrs), ...(i.sizes ? [["Sizes", Object.entries(i.sizes).filter(([, c]) => c > 0).map(([s, c]) => `${s}: ${c}`).join(", ")]] : []), ...(i.note ? [["Note", i.note]] : []), ...(i.fileId || i.voiceId ? [["Customer files", link]] : [])];
      return { name: i.name, ...(wpId ? { product_id: wpId, ...(v ? { variation_id: v.wpId } : {}) } : {}), quantity: i.qty, subtotal: rs(i.total), total: rs(net[n]), meta_data: meta.map(([key, value]) => ({ key, value })) };
    }),
    shipping_lines: [{ method_id: "flat_rate", method_title: o.shipping ? "Shipping" : "Free shipping", total: rs(o.shipping) }],
    meta_data: [{ key: "_printsoon_order", value: o.number }, { key: "PrintSoon order", value: o.number }, { key: "PrintSoon link", value: link }, ...(o.coupon ? [{ key: "Coupon used", value: o.coupon }] : []), ...(o.address.gstin ? [{ key: "GSTIN", value: o.address.gstin }] : [])],
  });
}
/** Makes one order the same on both sides. A change made in WordPress since the last look comes here; otherwise ours goes there. */
async function syncOrder(id: number): Promise<void> {
  const [o] = await db.select().from(orders).where(eq(orders.id, id));
  if (!o) return;
  if (!o.wpOrderId) {
    const w = await createWcOrder(o);
    await db.update(orders).set({ wpOrderId: w.id, wpStatus: w.status, wpDue: sql`${orders.status} <> ${o.status} or ${orders.paid} <> ${o.paid}` }).where(eq(orders.id, id));
    const same = paise(w.total) === o.total;
    await log(same ? `Order ${o.number} is in WordPress as #${w.id}` : `Order ${o.number} is in WordPress as #${w.id}, but its total there is ₹${w.total} instead of ₹${rs(o.total)}. Check the tax settings in WooCommerce.`, same);
    return;
  }
  let w: WcOrder;
  try { w = await wc<WcOrder>("GET", `orders/${o.wpOrderId}`); }
  catch (e) { if (e instanceof WpError && e.status === 404) { await db.update(orders).set({ wpDue: false, wpStatus: "trash" }).where(eq(orders.id, id)); return log(`Order ${o.number} was deleted in WordPress. It is kept here.`, false); } throw e; }
  if (w.status === "trash") { await db.update(orders).set({ wpDue: false, wpStatus: "trash" }).where(eq(orders.id, id)); return; }
  if (w.status !== o.wpStatus && w.status !== OUT[o.status]) {
    const to = IN[w.status];
    // Only if nobody changed it here in the meantime.
    if (to) {
      const [r] = await db.update(orders).set({ status: to, wpStatus: w.status, wpDue: false }).where(and(eq(orders.id, id), eq(orders.status, o.status)));
      if (!r.affectedRows) return;
      await log(`Order ${o.number}: ${STATUS[to]} (changed in WordPress)`);
      await send(o.email, `Order ${o.number}: ${STATUS[to]}`, [`Hi ${o.address.name},`, `Your order ${o.number} is now: ${STATUS[to]}.`], { label: "View your order", url: `${siteUrl()}/order/${o.token}` });
      return;
    }
    await db.update(orders).set({ wpStatus: w.status, wpDue: false }).where(eq(orders.id, id));
    return;
  }
  const body = { ...(w.status !== OUT[o.status] ? { status: OUT[o.status] } : {}), ...(o.razorpayPayment && w.transaction_id !== o.razorpayPayment ? { transaction_id: o.razorpayPayment } : {}) };
  if (Object.keys(body).length) { w = await wc<WcOrder>("PUT", `orders/${o.wpOrderId}`, body); await log(`Order ${o.number}: ${STATUS[o.status]} sent to WordPress`); }
  await db.update(orders).set({ wpStatus: w.status, wpDue: sql`${orders.status} <> ${o.status} or ${orders.paid} <> ${o.paid}` }).where(eq(orders.id, id));
}

/* ---------- Orders placed in the WordPress shop ---------- */
type WcWho = { first_name: string; last_name: string; address_1: string; address_2: string; city: string; state: string; postcode: string; phone?: string; email?: string };
type WcFull = WcOrder & {
  date_created_gmt: string; date_paid_gmt: string | null; billing: WcWho; shipping?: WcWho; discount_total: string; shipping_total: string; payment_method: string; customer_note: string; coupon_lines?: { code: string }[];
  line_items: { name: string; product_id: number; quantity: number; subtotal: string; meta_data?: { key: string; display_key?: string; display_value?: unknown }[] }[];
};
async function stateName(code: string) { await stateCode(""); return states?.names.get(code) ?? code; }
/** Copies one order here, so all orders can be followed in one place. Orders this website sent there are left out. */
async function importOrder(w: WcFull) {
  if (!(w.status in IN) || !w.line_items?.length || w.meta_data?.some((m) => m.key === "_printsoon_order")) return false;
  const b = w.billing, to = w.shipping?.address_1 ? w.shipping : b;
  const ids = w.line_items.map((l) => l.product_id).filter(Boolean);
  const prods = ids.length ? await db.select({ id: products.id, wpId: products.wpId, images: products.images }).from(products).where(inArray(products.wpId, ids)) : [];
  const phone = (b.phone ?? "").replace(/\D/g, "").slice(-10), lines = w.line_items.map((l) => ({ l, p: prods.find((p) => p.wpId === l.product_id), total: paise(l.subtotal) }));
  await db.transaction(async (tx) => {
    const [{ insertId }] = await tx.insert(orders).values({
      number: `WP${w.id}`, token: token(), email: (b.email ?? "").toLowerCase().slice(0, 190), phone, source: "wordpress",
      address: { name: `${to.first_name} ${to.last_name}`.trim() || `${b.first_name} ${b.last_name}`.trim() || "Customer", phone, line1: to.address_1 ?? "", line2: to.address_2 ?? "", city: to.city ?? "", state: await stateName(to.state ?? ""), pincode: to.postcode ?? "" },
      subtotal: lines.reduce((a, x) => a + x.total, 0), discount: paise(w.discount_total), shipping: paise(w.shipping_total), total: paise(w.total), coupon: w.coupon_lines?.[0]?.code.toUpperCase().slice(0, 40) ?? null,
      method: /razorpay/.test(w.payment_method) ? "razorpay" : "manual", status: IN[w.status], paid: !!w.date_paid_gmt, razorpayPayment: /^pay_/.test(w.transaction_id ?? "") ? w.transaction_id.slice(0, 60) : null,
      wpOrderId: w.id, wpStatus: w.status, wpTried: true, wpDue: false, note: w.customer_note || null, createdAt: new Date(`${w.date_created_gmt}Z`),
    });
    await tx.insert(orderItems).values(lines.map(({ l, p, total }) => ({
      orderId: insertId, productId: p?.id ?? null, name: l.name.slice(0, 255), image: p?.images[0] ?? null, qty: l.quantity, unit: Math.round(total / (l.quantity || 1)), total,
      attrs: Object.fromEntries((l.meta_data ?? []).filter((m) => !m.key.startsWith("_") && typeof m.display_value === "string").map((m) => [(m.display_key ?? m.key).slice(0, 80), (m.display_value as string).replace(/<[^>]+>/g, "").trim().slice(0, 300)])),
    })));
  });
  return true;
}
async function takeOrder(w: WcFull): Promise<boolean> {
  const [o] = await db.select({ id: orders.id, status: orders.wpStatus, source: orders.source }).from(orders).where(eq(orders.wpOrderId, w.id));
  if (!o) return importOrder(w);
  if (o.source === "wordpress" && o.status !== w.status) await syncOrder(o.id);
  return false;
}
/** The first time a year back, then only what changed since the last look. */
async function pullOrders() {
  const [s] = await db.select().from(settings).where(eq(settings.name, "wp_orders"));
  const since = (s?.value as { since?: string } | undefined)?.since, now = Date.now();
  const from = since ? `modified_after=${since}` : `after=${new Date(now - 365 * 86400_000).toISOString().slice(0, 19)}`;
  let n = 0;
  for (let page = 1; page <= 50; page++) {
    const list = await wc<WcFull[]>("GET", `orders?${from}&dates_are_gmt=true&orderby=id&order=asc&per_page=100&page=${page}`);
    for (const w of list) if (await takeOrder(w)) n++;
    if (list.length < 100) break;
  }
  const value = { since: new Date(now - 600_000).toISOString().slice(0, 19) };
  await db.insert(settings).values({ name: "wp_orders", value }).onDuplicateKeyUpdate({ set: { value } });
  if (n) { const { refreshPayments } = await import("./orders"); await refreshPayments(); }
  if (n) await log(`${n} ${n === 1 ? "order" : "orders"} placed in the WordPress shop ${n === 1 ? "was" : "were"} copied here`);
}

/* ---------- Coupons ---------- */
type WcCoupon = { id: number; code: string; status: string; amount: string; discount_type: string; minimum_amount: string; date_expires: string | null } & Record<string, unknown>;
const EXTRA = ["product_ids", "excluded_product_ids", "usage_limit", "usage_limit_per_user", "limit_usage_to_x_items", "free_shipping", "product_categories", "excluded_product_categories", "exclude_sale_items", "email_restrictions"];
const day = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86400_000).toISOString().slice(0, 10);
function readCoupon(w: WcCoupon) {
  const code = w.code.toUpperCase(), type = w.discount_type === "percent" ? "percent" : w.discount_type === "fixed_cart" ? "fixed" : null;
  const value = type === "percent" ? Number(w.amount) : paise(w.amount);
  const extra = EXTRA.some((k) => (Array.isArray(w[k]) ? (w[k] as unknown[]).length : w[k])) || paise(String(w.maximum_amount ?? "")) > 0;
  if (!type || extra || !/^[A-Z0-9]{3,40}$/.test(code) || !Number.isInteger(value) || value < 1 || (type === "percent" && value > 90)) return null;
  // WooCommerce stops a coupon when the expiry date begins; this shop stores the last day it works.
  return { code, type: type as "percent" | "fixed", value, minTotal: paise(w.minimum_amount), expires: w.date_expires ? day(w.date_expires.slice(0, 10), -1) : null, active: w.status === "publish" };
}
async function syncCoupons() {
  const list: WcCoupon[] = [];
  for (let page = 1; ; page++) { const l = await wc<WcCoupon[]>("GET", `coupons?per_page=100&page=${page}&status=any`); list.push(...l); if (l.length < 100) break; }
  const mine = await db.select().from(coupons);
  for (const w of list) {
    if (w.status === "trash") continue;
    const m = mine.find((c) => c.wpId === w.id) ?? mine.find((c) => !c.wpId && c.code === w.code.toUpperCase());
    const r = readCoupon(w);
    if (!r) { if (w.status === "publish") await log(`Coupon ${w.code} in WordPress uses rules this shop does not have, so it only works in WordPress.`, false); if (m?.wpId) await db.update(coupons).set({ active: false, wpDue: false }).where(eq(coupons.id, m.id)); continue; }
    const snap = JSON.stringify(r);
    if (!m) { if (r.active) { await db.insert(coupons).values({ ...r, wpId: w.id, wpSnap: snap, wpDue: false }); await log(`Coupon ${r.code} added from WordPress`); } }
    else if (m.wpId && m.wpSnap !== snap) { await db.update(coupons).set({ ...r, wpSnap: snap, wpDue: false }).where(eq(coupons.id, m.id)); await log(`Coupon ${r.code} updated from WordPress`); }
    else if (m.wpDue || !m.wpId) await sendCoupon(m, w.id);
  }
  for (const m of mine) {
    if (m.wpId && !list.some((w) => w.id === m.wpId && w.status !== "trash")) { await db.update(coupons).set({ active: false, wpId: null, wpSnap: null, wpDue: false }).where(eq(coupons.id, m.id)); await log(`Coupon ${m.code} was deleted in WordPress and is switched off here`); }
    else if (!m.wpId && m.wpDue && !list.some((w) => w.code.toUpperCase() === m.code && w.status !== "trash")) await sendCoupon(m, null);
  }
}
async function sendCoupon(m: typeof coupons.$inferSelect, id: number | null) {
  const w = await wc<WcCoupon>(id ? "PUT" : "POST", id ? `coupons/${id}` : "coupons", { code: m.code, status: m.active ? "publish" : "draft", discount_type: m.type === "percent" ? "percent" : "fixed_cart", amount: m.type === "percent" ? String(m.value) : rs(m.value), minimum_amount: rs(m.minTotal), date_expires: m.expires ? `${day(m.expires, 1)}T00:00:00` : null });
  const r = readCoupon(w);
  await db.update(coupons).set({ wpId: w.id, wpSnap: r ? JSON.stringify(r) : null, wpDue: false }).where(eq(coupons.id, m.id));
  await log(`Coupon ${m.code} sent to WordPress`);
}

/* ---------- Products ---------- */
type WcProduct = { id: number; type: string; images: { id: number; src: string }[]; attributes: { id: number; name: string; options: string[] }[] };
const optName = (s: string) => s.replace(/&amp;/g, "&").replace(/:$/, "").trim();
const priceOf = (price: number, regular: number) => ({ regular_price: rs(regular > price ? regular : price), sale_price: regular > price ? rs(price) : "" });
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
export type Pushed = { ok: boolean; message: string; conflict?: boolean; down?: boolean };

/** Sends one product edited here. Only what differs is sent. "force" keeps this shop's version even if WordPress changed as well. */
export async function pushProduct(id: number, force = false): Promise<Pushed> {
  let wrote = false;
  const r = await locked("wp", 20, async (): Promise<Pushed> => {
    const [p] = await db.select().from(products).where(eq(products.id, id));
    if (!p) return { ok: false, message: "Product not found." };
    const [rows, cats] = await Promise.all([db.select().from(variations).where(eq(variations.productId, id)).orderBy(variations.id), db.select({ id: productCategories.categoryId }).from(productCategories).where(eq(productCategories.productId, id))]);
    const stop = async (message: string, conflict = false): Promise<Pushed> => { await db.update(products).set({ pushDue: false }).where(eq(products.id, id)); await log(`${p.name}: ${message}`, false); return { ok: false, message, conflict }; };
    try {
      let wpId = p.wpId;
      const attrsFor = (list: WcProduct["attributes"], a: Record<string, string>) => Object.entries(a).map(([k, option]) => { const t = list.find((x) => optName(x.name) === k); return t?.id ? { id: t.id, option } : { name: t?.name ?? k, option }; });
      const newImage = (src: string) => { if (!siteUrl().startsWith("https")) throw new WpError("WordPress can only copy new pictures once this website is online with its https address."); return { src: siteUrl() + src }; };
      const batch = async (parent: number, body: { create?: unknown[]; update?: unknown[] }) => {
        const all = [...(body.update ?? []).map((x) => ["update", x] as const), ...(body.create ?? []).map((x) => ["create", x] as const)];
        for (let i = 0; i < all.length; i += 50) {
          const part = all.slice(i, i + 50);
          const res = await wc<Record<string, { error?: { message: string } }[]>>("POST", `products/${parent}/variations/batch`, { update: part.filter((x) => x[0] === "update").map((x) => x[1]), create: part.filter((x) => x[0] === "create").map((x) => x[1]) });
          wrote = true;
          const bad = Object.values(res).flat().find((x) => x?.error);
          if (bad) throw new WpError(`WordPress refused a price: ${bad.error!.message}`);
        }
      };
      // New prices go last, because WooCommerce uses the first one that fits.
      const fresh = (list: WcProduct["attributes"]) => rows.filter((v) => !v.wpId).map((v, i) => ({ attributes: attrsFor(list, v.attrs), ...priceOf(v.price, v.regular), stock_status: p.inStock ? "instock" : "outofstock", status: "publish", menu_order: 100000 + i }));
      if (!wpId) {
        const found = (await wc<{ id: number; type: string; meta_data: { key: string; value: unknown }[] }[]>("GET", `products?slug=${encodeURIComponent(p.slug)}&status=any`))[0];
        if (found && !found.meta_data.some((m) => m.key === "_printsoon_product" && String(m.value) === String(id))) return stop(`WordPress already has another product at the address ${p.slug}. Change the web address here.`);
        const w = found ?? await wc<WcProduct>("POST", "products", {
          name: p.name, slug: p.slug, type: p.mode === "variant" ? "variable" : "simple", status: "publish", short_description: p.short, description: p.description, stock_status: p.inStock ? "instock" : "outofstock",
          ...(p.mode === "flat" ? priceOf(p.price!, p.regular ?? p.price!) : {}), categories: cats, images: p.images.map(newImage), attributes: p.options.map((o, position) => ({ name: o.name, options: o.values, visible: true, variation: p.mode === "variant", position })), meta_data: [{ key: "_printsoon_product", value: String(id) }],
        });
        wrote = true;
        wpId = w.id;
        await db.update(products).set({ wpId, wpHash: null, followWp: false }).where(eq(products.id, id));
        if (p.mode === "variant") { const had = await wc<unknown[]>("GET", `products/${wpId}/variations?per_page=1`); if (!had.length) await batch(wpId, { create: fresh([]) }); }
      } else {
        const now = await readProduct(wpId);
        if (!now) return stop("It is not visible in WordPress, so the change was kept here only.");
        const c = convert(now.product, (x) => now.vars.get(x));
        if (!force && fingerprint(c) !== p.wpHash) return stop("This product was also changed in WordPress. Choose which version to keep.", true);
        if ((now.product.type === "variable") !== (p.mode === "variant")) return stop("Changing how a product is priced cannot be sent. Change its type in WordPress first.");
        const body: Record<string, unknown> = {};
        if (p.name !== c.name) body.name = p.name;
        if (p.slug !== c.slug) body.slug = p.slug;
        if (p.short !== c.short) body.short_description = p.short;
        if (p.description !== c.description) body.description = p.description;
        if (!same(cats.map((x) => x.id).sort(), [...c.categories].sort())) body.categories = cats;
        if (p.mode === "flat" && (p.price !== c.price || p.regular !== c.regular)) Object.assign(body, priceOf(p.price!, p.regular ?? p.price!));
        if (p.mode === "quote" && c.price) Object.assign(body, { regular_price: "", sale_price: "" });
        if (p.mode !== "variant" && p.inStock !== c.inStock) body.stock_status = p.inStock ? "instock" : "outofstock";
        const full = await wc<WcProduct>("GET", `products/${wpId}`);
        const paths = await Promise.all(c.imageUrls.map(picture));
        if (!same(p.images, paths.filter((x) => x !== null))) body.images = p.images.map((src) => { const i = paths.indexOf(src), w = i < 0 ? undefined : full.images.find((x) => x.src === c.imageUrls[i]); return w ? { id: w.id } : newImage(src); });
        if (!same(p.options, c.options)) {
          if (!same(p.options.map((o) => o.name).sort(), c.options.map((o) => o.name).sort())) return stop("Adding, removing or renaming a whole option must be done in WordPress. Changing its values here is fine.");
          body.attributes = full.attributes.map((a) => { const o = p.options.find((o) => o.name === optName(a.name)); return o ? { ...a, options: o.values } : a; });
        }
        if (Object.keys(body).length) { await wc("PUT", `products/${wpId}`, body); wrote = true; }
        if (p.mode === "variant") {
          const stock = p.inStock !== c.inStock ? { stock_status: p.inStock ? "instock" : "outofstock" } : {};
          const theirs = new Map(c.variations.map((v) => [v.wpId, v]));
          const update: unknown[] = [];
          for (const v of rows) if (v.wpId) { const t = theirs.get(v.wpId); const money = !t || t.price !== v.price || t.regular !== v.regular; if (money || Object.keys(stock).length) update.push({ id: v.wpId, ...(money ? priceOf(v.price, v.regular) : {}), ...stock }); }
          // A price removed here is switched off in WordPress, not deleted, so it can be brought back there.
          for (const v of c.variations) if (!rows.some((x) => x.wpId === v.wpId)) update.push({ id: v.wpId, status: "private" });
          await batch(wpId, { update, create: fresh(full.attributes) });
        }
      }
      await db.update(products).set({ followWp: true, wpHash: null, pushDue: false }).where(eq(products.id, id));
      return { ok: true, message: "" };
    } catch (e) {
      const m = say(e);
      // Part of it may have arrived. Remember WordPress's present version, so the next try is not mistaken for a conflict.
      if (wrote && p.wpId) { const now = await readProduct(p.wpId).catch(() => null); if (now) await db.update(products).set({ wpHash: fingerprint(convert(now.product, (x) => now.vars.get(x))) }).where(eq(products.id, id)); }
      const again = !(e instanceof WpError) || e.status === 0 || e.status >= 500 || e.status === 401 || e.status === 403 || e.status === 429;
      await db.update(products).set({ pushDue: again }).where(eq(products.id, id));
      await log(`${p.name}: ${m}`, false);
      return { ok: false, down: !(e instanceof WpError) || e.down, message: again ? `${m} It will be sent again automatically.` : m };
    }
  });
  if (r === BUSY) { await db.update(products).set({ pushDue: true }).where(eq(products.id, id)); return { ok: false, message: "WordPress is being checked right now. This change is sent right after." }; }
  if (!r.ok) return r;
  // Read it back, so the shop shows exactly what WordPress stored.
  const [p] = await db.select({ wpId: products.wpId, name: products.name }).from(products).where(eq(products.id, id));
  const back = await syncProduct(p.wpId!);
  await log(`${p.name}: sent to WordPress`);
  return { ok: true, message: back.ok ? "Also updated in WordPress." : "Sent to WordPress." };
}

/** Waiting to be sent. New products wait until they are shown on the website. */
const READY = sql`${products.pushDue} and (${products.wpId} is not null or ${products.published})`;

/* ---------- Doing the waiting work ---------- */
type Wait = { orders: Set<number>; coupons: boolean; fresh: Set<number>; timer?: NodeJS.Timeout };
const g = globalThis as unknown as { __wpo?: Wait };
const w = (g.__wpo ??= { orders: new Set(), coupons: false, fresh: new Set() });
const soon = (ms: number) => { clearTimeout(w.timer); w.timer = setTimeout(() => void flush(false), ms); };
/** Marks an order to be sent, then sends it in the background. The customer never waits for WordPress. */
export async function orderChanged(id: number) {
  await db.update(orders).set({ wpDue: true }).where(eq(orders.id, id));
  if (await canWrite()) { w.orders.add(id); soon(500); }
}
export async function orderChangedInWordPress(wpOrderId: number) {
  const [o] = await db.select({ id: orders.id }).from(orders).where(eq(orders.wpOrderId, wpOrderId));
  if (!(await canWrite())) return;
  if (o) w.orders.add(o.id); else w.fresh.add(wpOrderId);
  soon(1000);
}
export async function couponsChanged() { if (await canWrite()) { w.coupons = true; soon(500); } }

/** all: also everything marked due earlier and every open order, for the background check. */
export async function flush(all: boolean): Promise<void> {
  if (!(await canWrite())) return;
  const done = await locked("wpo", all ? 0 : 30, async () => {
    const ids = [...w.orders];
    w.orders.clear();
    const doCoupons = w.coupons || all;
    w.coupons = false;
    if (all) {
      const open = await db.select({ id: orders.id }).from(orders).where(sql`${orders.wpDue} or (${orders.wpOrderId} is not null and ${orders.source} = 'site' and ${orders.wpStatus} <> 'trash' and ${orders.createdAt} > now() - interval 90 day and ${orders.status} not in ('delivered','cancelled'))`).orderBy(orders.id).limit(300);
      for (const o of open) if (!ids.includes(o.id)) ids.push(o.id);
    }
    for (const id of ids) {
      try { await syncOrder(id); }
      catch (e) {
        const [o] = await db.select({ number: orders.number }).from(orders).where(eq(orders.id, id));
        await db.update(orders).set({ wpDue: true }).where(eq(orders.id, id));
        await log(`Order ${o?.number}: ${say(e)} It will be sent again automatically.`, false);
        // WordPress is down: stop here instead of waiting a minute for every order.
        if (e instanceof WpError && e.down) break;
      }
    }
    const fresh = [...w.fresh];
    w.fresh.clear();
    // Read by its number; an order that is gone or was already copied is skipped.
    for (const id of fresh) try { const w = await wc<WcFull>("GET", `orders/${id}`); if (await takeOrder(w)) { await log(`Order WP${id} came from the WordPress shop`); if (/^pay_/.test(w.transaction_id ?? "")) await lookUp(w.transaction_id); } } catch (e) { if (!(e instanceof WpError && e.status === 404)) await log(`Order #${id} in WordPress: ${say(e)}`, false); }
    if (all) try { await pullOrders(); } catch (e) { await log(`Orders from WordPress: ${say(e)}`, false); }
    if (doCoupons) try { await syncCoupons(); await clearCache(); } catch (e) { await log(`Coupons: ${say(e)}`, false); }
  });
  if (done === BUSY && !all) soon(3000);
  if (all) for (const p of await db.select({ id: products.id }).from(products).where(READY).limit(50)) if ((await pushProduct(p.id)).down) break;
}
export async function waiting() {
  const n = async (q: Promise<{ n: number }[]>) => Number((await q)[0].n);
  const [a, b, c] = await Promise.all([n(db.select({ n: sql<number>`count(*)` }).from(orders).where(eq(orders.wpDue, true))), n(db.select({ n: sql<number>`count(*)` }).from(products).where(READY)), n(db.select({ n: sql<number>`count(*)` }).from(coupons).where(eq(coupons.wpDue, true)))]);
  return { orders: a, products: b, coupons: c };
}

/* ---------- Switching it on ---------- */
export const TOPICS = ["product.created", "product.updated", "product.deleted", "product.restored", "order.created", "order.updated", "order.deleted", "coupon.created", "coupon.updated", "coupon.deleted", "coupon.restored"];
type Hook = { id: number; topic: string; status: string; delivery_url: string };
/** Checks the key and makes the WooCommerce webhooks for this website. Webhooks of other services are not touched. */
export async function connect(): Promise<Pushed> {
  if (!(await canWrite())) return { ok: false, message: "Press Connect to WordPress and approve first." };
  const url = `${siteUrl()}/api/wordpress`;
  try {
    const list = await wc<Hook[]>("GET", "webhooks?per_page=100");
    if (!siteUrl().startsWith("https") && !/^http:\/\/(localhost|127\.0\.0\.1)/.test(wpUrl()!)) return { ok: false, message: "The key works. Instant updates can be switched on once this website is online with its https address." };
    const secret = await webhookSecret();
    let made = 0;
    for (const topic of TOPICS) {
      const h = list.find((x) => x.topic === topic && x.delivery_url === url);
      const body = { name: `PrintSoon website: ${topic}`, topic, delivery_url: url, secret, status: "active" };
      if (h) await wc("PUT", `webhooks/${h.id}`, body); else { await wc("POST", "webhooks", body); made++; }
    }
    void flush(true).catch((e) => console.error("WordPress send", e));
    await log(`Connected. ${made ? `${made} instant update ${made === 1 ? "link was" : "links were"} made in WooCommerce.` : "All instant update links were already there and are active."}`);
    return { ok: true, message: "Connected in both directions." };
  } catch (e) { return { ok: false, message: say(e) }; }
}
