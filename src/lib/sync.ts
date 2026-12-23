import "server-only";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { and, eq, inArray, isNotNull, max, sql } from "drizzle-orm";
import { db } from "./db";
import { rupees } from "./format";
import { siteUrl } from "./mail";
import { clearCache } from "./queries";
import { categories, productCategories, products, settings, variations } from "./schema";
import { token } from "./security";
import { imageExists, storeImage } from "./uploads";
import { convert, dec, fingerprint, mediaName, uploadPath, type Converted, type WooCategory, type WooProduct, type WooVariation } from "./woo";

/*
 WordPress -> this shop. WordPress is only ever read.
 Instant:    WooCommerce webhook or an admin button -> syncProduct()
 Background: a timer (instrumentation.ts) -> syncAll(), which catches anything the webhook missed
 A product edited in this admin has followWp = false and is left alone until "Follow WordPress again" is pressed.
*/
export type SyncState = { running: boolean; startedAt: string | null; finishedAt: string | null; ok: boolean; message: string; changes: string[]; problems: string[]; lastWebhook: string | null };
export type SyncOptions = { auto: boolean; hours: number };
const IDLE: SyncState = { running: false, startedAt: null, finishedAt: null, ok: true, message: "Not checked yet.", changes: [], problems: [], lastWebhook: null };

export function wpUrl(): string | null {
  const raw = process.env.WP_URL?.trim().replace(/\/+$/, "");
  if (!raw || !URL.canParse(raw)) return null;
  const u = new URL(raw);
  if (u.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(u.hostname)) return null;
  // Once this shop itself is on the address, there is no WordPress there to read.
  const own = process.env.SITE_URL && URL.canParse(process.env.SITE_URL) ? new URL(process.env.SITE_URL).host : "";
  return u.host === own ? null : raw;
}
const read = async <T extends object>(name: string, base: T): Promise<T> => ({ ...base, ...(((await db.select().from(settings).where(eq(settings.name, name)))[0]?.value as Partial<T>) ?? {}) });
const write = (name: string, value: unknown) => db.insert(settings).values({ name, value }).onDuplicateKeyUpdate({ set: { value } });
export const getState = () => read<SyncState>("wp_state", IDLE);
export const getOptions = () => read<SyncOptions>("wp_options", { auto: true, hours: 6 });
export const setOptions = (o: SyncOptions) => write("wp_options", o);
const patch = async (x: Partial<SyncState>) => write("wp_state", { ...(await getState()), ...x });
export async function webhookSecret() {
  const s = await read<{ secret?: string }>("wp_secret", {});
  if (s.secret) return s.secret;
  // Two first visits at once must not end up with two different secrets.
  await db.insert(settings).values({ name: "wp_secret", value: { secret: token() } }).onDuplicateKeyUpdate({ set: { name: "wp_secret" } });
  return (await read<{ secret?: string }>("wp_secret", {})).secret!;
}

async function get<T>(q: string, tries = 3): Promise<{ data: T; total: number }> {
  const base = wpUrl();
  if (!base) throw new Error("The WordPress address is not set.");
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(`${base}/wp-json/wc/store/v1/${q}&_t=${Date.now()}`, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(45_000) });
      if (!r.ok) throw new Error(`WordPress answered with error ${r.status}.`);
      const data = (await r.json()) as T;
      if (!Array.isArray(data)) throw new Error("WordPress sent an answer that is not a product list.");
      return { data, total: Number(r.headers.get("x-wp-total") ?? NaN) };
    } catch (e) {
      if (i >= tries) throw e instanceof Error && /^WordPress/.test(e.message) ? e : new Error("WordPress did not answer.");
      await new Promise((ok) => setTimeout(ok, 1500 * i));
    }
  }
}
/** Reads every page and refuses a partial answer, so a struggling WordPress can never empty the shop. */
async function getAll<T extends { id: number }>(q: string): Promise<T[]> {
  const first = await get<T[]>(`${q}&per_page=100&page=1`);
  const pages = Math.ceil(first.total / 100);
  const out: T[][] = [first.data];
  let next = 2;
  await Promise.all([0, 1, 2].map(async () => { while (next <= pages) { const n = next++; out[n - 1] = (await get<T[]>(`${q}&per_page=100&page=${n}`)).data; } }));
  const list = [...new Map(out.flat().map((x) => [x.id, x])).values()];
  if (list.length !== first.total) throw new Error(`WordPress sent ${list.length} of ${first.total} items. Nothing was changed.`);
  return list;
}

/** One change at a time across all server processes. Returns BUSY when another run holds the lock. */
export const BUSY: unique symbol = Symbol("busy");
export async function locked<T>(name: "wp" | "wpo", wait: number, fn: () => Promise<T>): Promise<T | typeof BUSY> {
  return db.transaction(async (tx) => {
    const [rows] = (await tx.execute(sql`SELECT GET_LOCK(CONCAT(DATABASE(), ':', ${name}), ${wait}) AS got`)) as unknown as [{ got: number }[]];
    if (Number(rows[0]?.got) !== 1) return BUSY;
    try { return await fn(); } finally { await tx.execute(sql`SELECT RELEASE_LOCK(CONCAT(DATABASE(), ':', ${name}))`); }
  });
}

export async function picture(url: string): Promise<string | null> {
  const name = mediaName(url);
  if (/^[a-z0-9_-]+\.webp$/.test(name) && await fs.access(path.join(/*turbopackIgnore: true*/ process.cwd(), "public", "media", name)).then(() => true, () => false)) return `/media/${name}`;
  const file = `${createHash("sha256").update(uploadPath(url)).digest("hex").slice(0, 32)}.webp`;
  if (await imageExists(file)) return `/images/${file}`;
  // Only pictures from WordPress itself are downloaded.
  const base = new URL(wpUrl()!), u = new URL(url, base);
  const bare = (h: string) => h.replace(/^www\./, "");
  if (bare(u.host) !== bare(base.host) || u.protocol !== base.protocol) return null;
  const r = await fetch(u, { redirect: "error", signal: AbortSignal.timeout(30_000) });
  if (!r.ok || Number(r.headers.get("content-length") ?? 0) > 20 * 1024 * 1024) throw new Error(`picture could not be downloaded (${r.status})`);
  return (await storeImage(Buffer.from(await r.arrayBuffer()), file)) ? `/images/${file}` : null;
}

async function apply(c: Converted): Promise<string | null> {
  const [p] = await db.select().from(products).where(eq(products.wpId, c.wpId));
  if (p && !p.followWp) return null;
  const hash = fingerprint(c);
  if (p?.wpHash === hash) return null;
  const images = (await Promise.all(c.imageUrls.map(picture))).filter((x) => x !== null);
  const { wpId, imageUrls: _, categories: cats, variations: vars, ...row } = c;
  const old = p ? await db.select().from(variations).where(eq(variations.productId, p.id)).orderBy(variations.id) : [];
  const known = cats.length ? (await db.select({ id: categories.id }).from(categories).where(inArray(categories.id, cats))).map((x) => x.id) : [];
  await db.transaction(async (tx) => {
    let id = p?.id;
    // "" means this sync hid the product when it left WordPress, so it may show it again. A product hidden by the admin stays hidden.
    if (id) await tx.update(products).set({ ...row, images, wpHash: hash, ...(p.wpHash === "" ? { published: true } : {}) }).where(eq(products.id, id));
    else {
      const [{ top }] = await tx.select({ top: max(products.position) }).from(products);
      [{ insertId: id }] = await tx.insert(products).values({ ...row, images, wpId, wpHash: hash, position: (top ?? 0) + 1 });
    }
    await tx.delete(variations).where(eq(variations.productId, id));
    // Order matters: the first fitting price wins, as in WooCommerce.
    for (let i = 0; i < vars.length; i += 500) await tx.insert(variations).values(vars.slice(i, i + 500).map((v) => ({ ...v, productId: id! })));
    await tx.delete(productCategories).where(eq(productCategories.productId, id));
    if (known.length) await tx.insert(productCategories).values(known.map((categoryId) => ({ productId: id!, categoryId })));
  });
  if (!p) return `${c.name}: added`;
  if (p.wpHash === "") return `${c.name}: shown again`;
  const what: string[] = [];
  if (p.name !== c.name) what.push(`renamed from ${p.name}`);
  if (p.price !== c.price) what.push(`from-price ${p.price ? rupees(p.price) : "none"} → ${c.price ? rupees(c.price) : "none"}`);
  const line = (v: { attrs: Record<string, string>; price: number; regular: number }) => JSON.stringify([Object.entries(v.attrs).sort(), v.price, v.regular]);
  const before = new Set(old.map(line)), n = vars.filter((v) => !before.has(line(v))).length, gone = old.length - (vars.length - n);
  if (n) what.push(`${n} ${n === 1 ? "price" : "prices"} changed`);
  else if (gone > 0) what.push(`${gone} ${gone === 1 ? "price" : "prices"} removed`);
  if (p.inStock !== c.inStock) what.push(c.inStock ? "back in stock" : "out of stock");
  if (JSON.stringify(p.images) !== JSON.stringify(images)) what.push("pictures");
  if (p.short !== c.short || p.description !== c.description) what.push("description");
  if (JSON.stringify(p.options) !== JSON.stringify(c.options)) what.push("options");
  // The first run after installing only records fingerprints, so "nothing visible changed" is not reported.
  return what.length ? `${c.name}: ${what.join(", ")}` : null;
}
async function hide(wpIds: number[]) {
  if (!wpIds.length) return [];
  const rows = await db.select().from(products).where(and(inArray(products.wpId, wpIds), eq(products.followWp, true), eq(products.published, true)));
  if (rows.length) await db.update(products).set({ published: false, wpHash: "" }).where(inArray(products.id, rows.map((r) => r.id)));
  return rows.map((r) => `${r.name}: hidden, no longer in WordPress`);
}
async function syncCategories() {
  const list = await getAll<WooCategory>("products/categories?hide_empty=false");
  const have = new Map((await db.select().from(categories)).map((c) => [c.id, c]));
  const problems: string[] = [];
  for (const c of list) {
    const row = { name: dec(c.name), slug: c.slug, parentId: c.parent || null }, h = have.get(c.id);
    if (h && h.name === row.name && h.slug === row.slug && h.parentId === row.parentId) continue;
    try { await db.insert(categories).values({ id: c.id, ...row }).onDuplicateKeyUpdate({ set: { name: row.name, parentId: row.parentId } }); } catch { problems.push(`Category ${row.name} could not be saved.`); }
  }
  return problems;
}

/** One product as WordPress shows it to customers, or null when it is not visible there. */
export async function readProduct(wpId: number) {
  const [found, vars] = await Promise.all([get<WooProduct[]>(`products?include=${wpId}`), getAll<WooVariation>(`products?type=variation&parent=${wpId}`)]);
  const product = found.data.find((x) => x.id === wpId);
  return product ? { product, vars: new Map(vars.map((v) => [v.id, v])) } : null;
}
/** One product, right now. Waits its turn if a full check is running. */
export async function syncProduct(wpId: number): Promise<{ ok: boolean; message: string; busy?: boolean }> {
  try {
    const r = await locked("wp", 20, async () => {
      const now = await readProduct(wpId);
      if (!now) return (await hide([wpId]))[0] ?? null;
      const c = convert(now.product, (id) => now.vars.get(id));
      if (c.categories.length && (await db.select({ id: categories.id }).from(categories).where(inArray(categories.id, c.categories))).length < c.categories.length) await syncCategories();
      return apply(c);
    });
    if (r === BUSY) return { ok: false, busy: true, message: "A full check is running. Please try again in a minute." };
    await clearCache();
    return { ok: true, message: r ?? "Already the same as WordPress." };
  } catch (e) {
    console.error("WordPress sync of product", wpId, e);
    return { ok: false, message: e instanceof Error && /^(WordPress|The WordPress)/.test(e.message) ? e.message : "This product could not be updated from WordPress." };
  }
}

/** Everything. Several minutes at most; the shop keeps selling from its own database meanwhile. */
export async function syncAll(): Promise<boolean> {
  const done = await locked("wp", 0, async () => {
    await patch({ running: true, startedAt: new Date().toISOString(), message: "Reading products from WordPress…" });
    const changes: string[] = [], problems: string[] = [];
    try {
      problems.push(...await syncCategories());
      const list = await getAll<WooProduct>("products?orderby=id");
      const vars = new Map((await getAll<WooVariation>("products?type=variation&orderby=id")).map((v) => [v.id, v]));
      const mine = await db.select({ wpId: products.wpId, followWp: products.followWp, published: products.published }).from(products).where(isNotNull(products.wpId));
      const ids = new Set(list.map((p) => p.id));
      const missing = mine.filter((m) => m.followWp && m.published && !ids.has(m.wpId!)).map((m) => m.wpId!);
      if (missing.length > 5 && missing.length > mine.length * 0.2) throw new Error(`WordPress is missing ${missing.length} products that were there before. Nothing was changed.`);
      await patch({ message: "Comparing products…" });
      for (const p of list) {
        try { const r = await apply(convert(p, (id) => vars.get(id))); if (r) changes.push(r); }
        catch (e) { console.error("WordPress sync", p.id, e); problems.push(`${dec(p.name)} could not be updated.`); }
      }
      changes.push(...await hide(missing));
      const n = changes.length;
      await patch({ running: false, finishedAt: new Date().toISOString(), ok: !problems.length, changes: changes.slice(0, 200), problems: problems.slice(0, 50), message: `${list.length} products checked. ${n ? `${n} ${n === 1 ? "product" : "products"} updated.` : "Everything already matched."}` });
    } catch (e) {
      console.error("WordPress sync", e);
      await patch({ running: false, finishedAt: new Date().toISOString(), ok: false, changes, problems, message: e instanceof Error && /^(WordPress|The WordPress)/.test(e.message) ? e.message : "The check stopped because of an error. The shop was left as it was." });
    }
    await clearCache();
    return true;
  });
  return done === true;
}

type Queue = { ids: Set<number>; timer?: NodeJS.Timeout; busy: boolean };
const g = globalThis as unknown as { __wpq?: Queue; __wpt?: NodeJS.Timeout };
const q = (g.__wpq ??= { ids: new Set(), busy: false });
/** WooCommerce sends one message per changed price. They are gathered for 2 seconds and handled once per product. */
export function queueProduct(wpId: number) {
  q.ids.add(wpId);
  clearTimeout(q.timer);
  q.timer = setTimeout(drain, 2000);
}
async function drain() {
  if (q.busy) return;
  q.busy = true;
  const results: string[] = [];
  let ok = true;
  try {
    for (const id of q.ids) {
      q.ids.delete(id);
      const r = await syncProduct(id);
      // A full check may have read this product before it changed, so it is tried again until the check is over.
      if (r.busy) { q.ids.add(id); await new Promise((next) => setTimeout(next, 1000)); continue; }
      ok &&= r.ok;
      results.push(r.message);
    }
    await patch({ lastWebhook: `${new Date().toISOString()}|${ok ? "" : "Problem: "}${results.slice(-3).join("; ")}` });
  } catch (e) { console.error("WordPress updates", e); } finally { q.busy = false; }
  if (q.ids.size) q.timer = setTimeout(drain, 100);
}

/** Every 4 minutes: keeps the site awake, looks for missed payments, and checks whether a full check with WordPress is due. Started once per server process. */
export function startTimer() {
  if (g.__wpt) return;
  const tick = async () => {
    // Hostinger stops a site after 5 minutes without a visitor, and with it these checks.
    if (siteUrl().startsWith("https")) await fetch(`${siteUrl()}/api/cart`, { cache: "no-store", signal: AbortSignal.timeout(10_000) }).catch(() => {});
    try { await (await import("./orders")).checkPayments(); } catch (e) { console.error("Payment check", e instanceof Error ? e.message : e); }
    try {
      if (!wpUrl()) return;
      const { flush } = await import("./wp-push");
      await flush(true);
      const [o, s] = await Promise.all([getOptions(), getState()]);
      if (o.auto && Date.now() - Date.parse(s.startedAt ?? "2000-01-01") >= o.hours * 3600_000) await syncAll();
    } catch (e) { console.error("WordPress timer", e instanceof Error ? e.message : e); }
  };
  g.__wpt = setInterval(tick, 240_000);
  setTimeout(tick, 60_000).unref();
  g.__wpt.unref();
}
