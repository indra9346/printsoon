"use server";
import { and, eq, inArray, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import sanitizeHtml from "sanitize-html";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { STATES, STATUS, type Settings } from "@/lib/config";
import { db } from "@/lib/db";
import { FIXED } from "@/lib/fixed-pages";
import { send, siteUrl } from "@/lib/mail";
import { clearCache, getSettings, today } from "@/lib/queries";
import { coupons, menu, messages, orders, pages, posts, productCategories, products, reviews, settings, variations, type Attrs, type Option, type OrderStatus } from "@/lib/schema";
import { canWrite, couponsChanged, orderChanged, pushProduct } from "@/lib/wp-push";
import type { FormState } from "./shop";

const clean = (h: string) => sanitizeHtml(h, { allowedTags: ["p", "br", "b", "strong", "i", "em", "u", "h2", "h3", "h4", "ul", "ol", "li", "a", "table", "thead", "tbody", "tr", "td", "th", "blockquote", "img"], allowedAttributes: { a: ["href"], img: ["src", "alt"], td: ["colspan", "rowspan"] }, allowedSchemes: ["https", "mailto", "tel"] });
const slug = z.string().trim().toLowerCase().max(160).regex(/^[a-z0-9]+(-+[a-z0-9]+)*$/, "The web address can only use small letters, numbers and hyphens.");
const money = (what: string) => z.string().trim().transform((s) => s.replace(/[₹,\s]/g, "")).pipe(z.string().regex(/^\d{1,8}(\.\d{1,2})?$/, `Enter ${what} in rupees, for example 499.`)).transform((s) => Math.round(Number(s) * 100));
const optMoney = (what: string) => z.union([z.literal("").transform(() => null), money(what)]);
const imagePath = z.string().regex(/^\/(media|images|brand|home)\/[\w./-]+$/).refine((s) => !s.includes(".."));
const on = z.string().optional().transform((v) => v === "on");
const fail = (e: z.ZodError): FormState => ({ error: e.issues[0]?.message ?? "Please check the form." });
const id = z.coerce.number().int().positive();
const data = (f: FormData) => Object.fromEntries(f) as Record<string, unknown>;
const saved = async (): Promise<{ ok: string }> => { await clearCache(); revalidatePath("/", "layout"); return { ok: "Saved." }; };

export async function saveOrder(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const v = z.object({ id, status: z.enum(Object.keys(STATUS) as [OrderStatus, ...OrderStatus[]]), tracking: z.string().trim().max(255), paid: on, email: on }).safeParse(data(f));
  if (!v.success) return fail(v.error);
  const d = v.data;
  const [o] = await db.select().from(orders).where(eq(orders.id, d.id));
  if (!o) return { error: "Order not found." };
  await db.update(orders).set({ status: d.status, tracking: d.tracking || null, paid: d.paid }).where(eq(orders.id, d.id));
  await orderChanged(d.id);
  let mailed = "";
  if (d.email && d.status !== o.status) {
    const ok = await send(o.email, `Order ${o.number}: ${STATUS[d.status]}`, [`Hi ${o.address.name},`, `Your order ${o.number} is now: ${STATUS[d.status]}.`, ...(d.tracking ? [`Tracking: ${d.tracking}`] : [])], { label: "View your order", url: `${siteUrl()}/order/${o.token}` });
    mailed = ok ? " The customer was emailed." : " The email was not sent, because email is not set up or did not respond.";
  }
  revalidatePath("/", "layout");
  return { ok: `Order updated.${mailed}` };
}

const parseOptions = (t: string): Option[] | string => {
  const out: Option[] = [];
  for (const l of t.split("\n").map((x) => x.trim()).filter(Boolean)) {
    const i = l.indexOf(":");
    const name = l.slice(0, i).trim();
    const values = [...new Set(l.slice(i + 1).split("|").map((x) => x.trim()).filter(Boolean))];
    if (i < 1 || !values.length) return `Write each option as Name: value | value. Check “${l.slice(0, 60)}”.`;
    if (out.some((o) => o.name === name)) return `The option ${name} is listed twice.`;
    out.push({ name, values });
  }
  return out;
};
export async function saveProduct(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const v = z.object({
    id: z.coerce.number().int().min(0), name: z.string().trim().min(2, "Enter the product name.").max(255), slug, short: z.string().max(5000), description: z.string().max(200000),
    mode: z.enum(["variant", "flat", "quote"]), price: optMoney("the price"), regular: optMoney("the old price"), minQty: z.coerce.number().int().min(1, "The minimum quantity is at least 1.").max(10000),
    sizeOption: z.string().trim().max(80), options: z.string().max(60000), images: z.string(), inStock: on, published: on, bestSeller: z.coerce.number().int().min(0).max(1000000),
  }).safeParse(data(f));
  if (!v.success) return fail(v.error);
  const { id: pid, ...d } = v.data;
  const opts = parseOptions(d.options);
  if (typeof opts === "string") return { error: opts };
  if (d.sizeOption && !opts.some((o) => o.name === d.sizeOption)) return { error: "The size option must be one of the options listed." };
  if (d.mode === "flat" && !d.price) return { error: "Enter a price per piece." };
  const imgs = z.array(imagePath).max(20).safeParse(JSON.parse(d.images));
  if (!imgs.success) return { error: "One of the pictures is not valid. Please add it again." };
  const [same] = await db.select({ id: products.id }).from(products).where(and(eq(products.slug, d.slug), ne(products.id, pid)));
  if (same) return { error: "Another product already uses this web address." };
  // For priced combinations the "from" price on cards is worked out from the price table, so it is not typed by hand.
  const { price, regular, ...rest } = d;
  const row = { ...rest, short: clean(d.short), description: clean(d.description), sizeOption: d.sizeOption || null, options: opts, images: imgs.data, ...(d.mode === "flat" ? { price, regular: regular && price && regular > price ? regular : price } : d.mode === "quote" ? { price: null, regular: null } : {}) };
  const cats = z.array(id).parse(f.getAll("category"));
  // Editing anything that comes from WordPress makes this product "managed here". Showing, hiding, the minimum quantity and the best-seller score exist only here.
  let own = false;
  if (pid) {
    const [[was], had] = await Promise.all([db.select().from(products).where(eq(products.id, pid)), db.select({ id: productCategories.categoryId }).from(productCategories).where(eq(productCategories.productId, pid))]);
    if (!was) return { error: "Product not found." };
    const text = (h: string) => clean(h).replace(/\r\n/g, "\n").trim();
    const view = (x: typeof was, c: number[]) => JSON.stringify([x.name, x.slug, text(x.short), text(x.description), x.mode, x.mode === "flat" ? [x.price, x.regular] : 0, x.options, x.images, x.inStock, [...c].sort()]);
    // Browsers rewrite line endings; text that was not really edited keeps its stored form.
    if (text(row.short) === text(was.short)) row.short = was.short;
    if (text(row.description) === text(was.description)) row.description = was.description;
    own = !!was.wpId && was.followWp && view(was, had.map((h) => h.id)) !== view({ ...was, ...row }, cats);
  }
  let to = pid;
  await db.transaction(async (tx) => {
    if (pid) await tx.update(products).set(own ? { ...row, followWp: false } : row).where(eq(products.id, pid));
    else [{ insertId: to }] = await tx.insert(products).values(row);
    await tx.delete(productCategories).where(eq(productCategories.productId, to));
    if (cats.length) await tx.insert(productCategories).values(cats.map((c) => ({ productId: to, categoryId: c })));
  });
  if (d.mode === "variant") await fromPrice(to);
  const [now] = await db.select({ wpId: products.wpId, published: products.published, wpHash: products.wpHash }).from(products).where(eq(products.id, to));
  // New products are sent once they are shown on the website.
  if ((await canWrite()) && now.published && (own || !now.wpId)) {
    if (!pid) { await db.update(products).set({ pushDue: d.mode !== "variant" }).where(eq(products.id, to)); }
    else if (now.wpId || d.mode !== "variant" || (await db.select({ id: variations.id }).from(variations).where(eq(variations.productId, to)).limit(1)).length) {
      const r = await pushProduct(to);
      await saved();
      return r.ok ? { ok: `Saved. ${r.message}` } : { ok: `Saved on this website. ${r.message}` };
    }
  }
  const done = await saved();
  if (!pid) redirect(`/admin/products/${to}`);
  return done;
}
async function fromPrice(productId: number) {
  const v = await db.select({ price: variations.price, regular: variations.regular }).from(variations).where(eq(variations.productId, productId));
  const low = v.filter((x) => x.price > 0).sort((a, b) => a.price - b.price)[0];
  await db.update(products).set({ price: low?.price ?? null, regular: low?.regular ?? null }).where(eq(products.id, productId));
}
const change = z.object({ id: z.number().int(), attrs: z.record(z.string(), z.string()).optional(), price: z.number().int().min(100).max(1e9), regular: z.number().int().min(100).max(1e9) });
export async function savePrices(productId: number, changes: z.infer<typeof change>[], removed: number[]): Promise<{ error?: string; ok?: string }> {
  await requireAdmin();
  const v = z.object({ productId: id, changes: z.array(change).max(5000), removed: z.array(id).max(5000) }).safeParse({ productId, changes, removed });
  if (!v.success) return { error: "Every price must be at least ₹1." };
  const [p] = await db.select().from(products).where(eq(products.id, productId));
  if (!p) return { error: "Product not found." };
  const rows = await db.select().from(variations).where(eq(variations.productId, productId));
  if ([...changes.map((c) => c.id).filter(Boolean), ...removed].some((x) => !rows.some((r) => r.id === x))) return { error: "These prices were updated meanwhile. Reload the page and try again." };
  const keyOf = (a: Attrs) => JSON.stringify(Object.entries(a).sort());
  const known = new Set(rows.filter((r) => !removed.includes(r.id)).map((r) => keyOf(r.attrs)));
  for (const c of changes) if (!c.id) {
    if (!c.attrs || Object.entries(c.attrs).some(([k, x]) => !p.options.find((o) => o.name === k)?.values.includes(x))) return { error: "Save the options first, then add their prices." };
    if (known.has(keyOf(c.attrs))) return { error: "That combination already has a price. Change it in the table instead." };
    known.add(keyOf(c.attrs));
  }
  await db.transaction(async (tx) => {
    if (p.wpId && changes.length + removed.length) await tx.update(products).set({ followWp: false }).where(eq(products.id, productId));
    if (removed.length) await tx.delete(variations).where(and(eq(variations.productId, productId), inArray(variations.id, removed)));
    for (const c of changes) {
      const set = { price: c.price, regular: Math.max(c.regular, c.price) };
      if (c.id) await tx.update(variations).set(set).where(and(eq(variations.id, c.id), eq(variations.productId, productId)));
      else await tx.insert(variations).values({ productId, attrs: c.attrs!, ...set });
    }
  });
  if (p.mode === "variant") await fromPrice(productId);
  const r = (await canWrite()) && p.published && changes.length + removed.length ? await pushProduct(productId) : null;
  await clearCache();
  revalidatePath("/", "layout");
  return { ok: `Saved ${changes.length + removed.length} price ${changes.length + removed.length === 1 ? "change" : "changes"}${r && !r.ok ? " on this website" : ""}.${r ? ` ${r.message}` : ""}` };
}

export async function setMessage(f: FormData) {
  await requireAdmin();
  await db.update(messages).set({ done: f.get("done") === "1" }).where(eq(messages.id, id.parse(f.get("id"))));
  redirect(f.get("done") === "1" ? "/admin/messages" : "/admin/messages?done=1");
}
export async function setReview(f: FormData) {
  await requireAdmin();
  const rid = id.parse(f.get("id"));
  if (f.get("do") === "delete") await db.delete(reviews).where(eq(reviews.id, rid));
  else await db.update(reviews).set({ approved: f.get("do") === "approve" }).where(eq(reviews.id, rid));
  await clearCache();
  redirect("/admin/reviews");
}
export async function saveCoupon(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const v = z.object({ id: z.coerce.number().int().min(0), code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,40}$/, "Use 3 or more letters and numbers for the code."), type: z.enum(["percent", "fixed"]), value: z.string(), minTotal: optMoney("the minimum order"), firstOrderOnly: on, showInBanner: on, active: on, expires: z.union([z.literal(""), z.iso.date()]) }).safeParse(data(f));
  if (!v.success) return fail(v.error);
  const { id: cid, ...d } = v.data;
  const value = d.type === "percent" ? z.coerce.number().int().min(1).max(90).safeParse(d.value) : money("the discount").safeParse(d.value);
  if (!value.success || value.data < 1) return { error: d.type === "percent" ? "Enter a percentage from 1 to 90." : "Enter the discount in rupees." };
  const [same] = await db.select({ id: coupons.id }).from(coupons).where(and(eq(coupons.code, d.code), ne(coupons.id, cid)));
  if (same) return { error: "This code already exists." };
  const row = { ...d, value: value.data, minTotal: d.minTotal ?? 0, expires: d.expires || null };
  if (cid) await db.update(coupons).set({ ...row, wpDue: true }).where(eq(coupons.id, cid));
  else await db.insert(coupons).values(row);
  await couponsChanged();
  return saved();
}
export async function saveSettings(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const link = z.union([z.literal(""), z.url({ protocol: /^https$/, error: "Social links must start with https://" })]);
  const v = z.object({ phone: z.string().trim().min(8, "Enter the phone number.").max(30), whatsapp: z.string().trim().transform((s) => s.replace(/\D/g, "")).pipe(z.string().regex(/^\d{11,14}$/, "Enter the WhatsApp number with 91 in front.")), email: z.email("Enter a valid email."), address: z.string().trim().max(300), announcements: z.string().max(1000), shippingFlat: money("shipping"), freeAbove: money("the free shipping amount"), homeState: z.enum(STATES as [string, ...string[]]), homeFreeAbove: money("the free shipping amount"), payLater: on, instagram: link, facebook: link, youtube: link, linkedin: link }).safeParse(data(f));
  if (!v.success) return fail(v.error);
  const value: Settings = { ...(await getSettings()), ...v.data, announcements: v.data.announcements.split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 6) };
  await db.insert(settings).values({ name: "store", value }).onDuplicateKeyUpdate({ set: { value } });
  return saved();
}
/** Switches the whole shop between the printsoon.in look and the printmine.in format. */
export async function saveFormat(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const v = z.enum(["printsoon", "printmine"], "Choose a format.").safeParse(f.get("format"));
  if (!v.success) return fail(v.error);
  await clearCache(); // Start from the newest settings, also when another copy of the site saved them.
  const value: Settings = { ...(await getSettings()), format: v.data };
  await db.insert(settings).values({ name: "store", value }).onDuplicateKeyUpdate({ set: { value } });
  await saved();
  return { ok: v.data === "printmine" ? "PrintMine format is on." : "PrintMine format is off. The printsoon.in style is showing." };
}
const menuItems = z.array(z.object({ label: z.string().trim().min(1, "Give every product in the menu a name.").max(160), slug: z.string().trim().min(1, "Choose a product on every line.").max(190) })).max(60);
export async function saveMenu(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const v = z.object({ id: z.coerce.number().int().min(0), label: z.string().trim().min(2, "Enter the menu name.").max(120), items: z.string().max(40000) }).safeParse(data(f));
  if (!v.success) return fail(v.error);
  let raw: unknown;
  try { raw = JSON.parse(v.data.items); } catch { return { error: "Please check the list." }; }
  const l = menuItems.safeParse(raw);
  if (!l.success) return fail(l.error);
  const items = l.data;
  const have = items.length ? await db.select({ slug: products.slug }).from(products).where(and(inArray(products.slug, items.map((i) => i.slug)), eq(products.published, true))) : [];
  const missing = items.find((i) => !have.some((h) => h.slug === i.slug));
  if (missing) return { error: `No visible product has the address “${missing.slug}”.` };
  if (v.data.id) { await db.update(menu).set({ label: v.data.label, items }).where(eq(menu.id, v.data.id)); return saved(); }
  const s = makeSlug(v.data.label), [p] = await db.select({ id: pages.id }).from(pages).where(eq(pages.slug, s)), [m] = await db.select({ id: menu.id }).from(menu).where(eq(menu.slug, s));
  if (!s || p || m || TAKEN.includes(s)) return { error: "This name is already in use. Choose another one." };
  await db.insert(menu).values({ label: v.data.label, slug: s, items });
  return saved();
}
export async function deleteMenu(f: FormData) {
  await requireAdmin();
  await db.delete(menu).where(eq(menu.id, id.parse(f.get("id"))));
  await clearCache();
  redirect("/admin/menu");
}

const TAKEN = ["account", "admin", "api", "blog", "cart", "category", "checkout", "contact", "images", "media", "order", "preview", "product", "quote", "shop", "search", "track-order", "wishlist"];
const makeSlug = (t: string) => t.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80).replace(/-+$/, "");
async function realProducts(list: string[]) {
  const have = list.length ? await db.select({ slug: products.slug }).from(products).where(inArray(products.slug, list)) : [];
  return list.find((x) => !have.some((h) => h.slug === x));
}
const slugs = (t: string | undefined) => [...new Set((t ?? "").split(/\s+/).filter(Boolean))].slice(0, 200);

export async function savePage(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const v = z.object({ id: z.coerce.number().int().min(0), title: z.string().trim().min(2, "Enter a title.").max(200), slug: z.string().optional(), body: z.string().max(300000), products: z.string().optional() }).safeParse(data(f));
  if (!v.success) return fail(v.error);
  const d = v.data, list = d.products === undefined ? undefined : slugs(d.products);
  const missing = list && (await realProducts(list));
  if (missing) return { error: `No product has the address “${missing}”.` };
  const row = { title: d.title, body: clean(d.body), ...(list ? { products: list.length ? list : d.id ? [] : null } : {}) };
  if (d.id) { await db.update(pages).set(row).where(eq(pages.id, d.id)); return saved(); }
  const s = slug.safeParse(d.slug || makeSlug(d.title));
  if (!s.success) return fail(s.error);
  const [[p], [m]] = await Promise.all([db.select({ id: pages.id }).from(pages).where(eq(pages.slug, s.data)), db.select({ id: menu.id }).from(menu).where(eq(menu.slug, s.data))]);
  if (p || m || TAKEN.includes(s.data)) return { error: "This web address is already in use. Choose another one." };
  const [{ insertId }] = await db.insert(pages).values({ ...row, slug: s.data });
  await clearCache();
  redirect(`/admin/content/${insertId}`);
}
export async function deletePage(f: FormData) {
  await requireAdmin();
  const [p] = await db.select({ id: pages.id, slug: pages.slug }).from(pages).where(eq(pages.id, id.parse(f.get("id"))));
  if (p && !FIXED.includes(p.slug)) await db.delete(pages).where(eq(pages.id, p.id));
  await clearCache();
  redirect("/admin/content");
}

export async function savePost(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const v = z.object({ id: z.coerce.number().int().min(0), title: z.string().trim().min(2, "Enter a title.").max(200), slug: z.string(), body: z.string().max(300000), excerpt: z.string().trim().max(1000), image: z.union([z.literal(""), imagePath]), date: z.iso.date("Choose a date."), category: z.string().trim().max(80), author: z.string().trim().max(120), products: z.string(), do: z.enum(["publish", "draft"]) }).safeParse(data(f));
  if (!v.success) return fail(v.error);
  const d = v.data, s = slug.safeParse(d.slug.trim() || makeSlug(d.title));
  if (!s.success) return fail(s.error);
  const [same] = await db.select({ id: posts.id }).from(posts).where(and(eq(posts.slug, s.data), ne(posts.id, d.id)));
  if (same) return { error: "Another article already uses this web address." };
  const list = slugs(d.products), missing = await realProducts(list), body = clean(d.body), text = body.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
  if (missing) return { error: `No product has the address “${missing}”.` };
  const live = d.do === "publish";
  if (live && !text && !body.includes("<img")) return { error: "Write the article before you publish it." };
  // Without a summary, the first words of the article are used on cards and in Google.
  const excerpt = d.excerpt || (text.length > 180 ? `${text.slice(0, 180).replace(/\s\S*$/, "")}…` : text);
  const row = { title: d.title, slug: s.data, body, excerpt, image: d.image || null, date: d.date, published: live, category: d.category, author: d.author, products: list.length ? list : null };
  if (d.id) {
    await db.update(posts).set(row).where(eq(posts.id, d.id));
    await saved();
    return { ok: !live ? "Saved as a draft. Visitors do not see it." : d.date > today() ? "Saved. It appears by itself on the date you chose." : "Published." };
  }
  const [{ insertId }] = await db.insert(posts).values(row);
  await clearCache();
  redirect(`/admin/blog/${insertId}?made=1`);
}
export async function deletePost(f: FormData) {
  await requireAdmin();
  await db.delete(posts).where(eq(posts.id, id.parse(f.get("id"))));
  await clearCache();
  redirect("/admin/blog");
}
