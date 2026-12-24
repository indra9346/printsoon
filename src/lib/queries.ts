import "server-only";
import { and, asc, desc, eq, inArray, like, ne, or, sql } from "drizzle-orm";
import { db } from "./db";
import { DEFAULTS, type Settings } from "./config";
import { rupees } from "./format";
import { HOME, type Home, type SectionKey } from "./home-data";
import { categories, coupons, menu, pages, posts, productCategories, products, reviews, settings, variations } from "./schema";

const g = globalThis as unknown as { __cache?: Map<string, { at: number; v: Promise<unknown> }>; __mark?: { seen: string; at: number; busy?: Promise<void> } };
const store = (g.__cache ??= new Map());
const mark = (g.__mark ??= { seen: "", at: 0 });
/** Hosting can run several copies of the site. A mark in the database tells every copy, within 2 seconds, that something was changed. */
async function follow() {
  if (Date.now() - mark.at < 2000) return;
  await (mark.busy ??= (async () => {
    try {
      const [row] = await db.select().from(settings).where(eq(settings.name, "changed"));
      const now = String((row?.value as { at?: string } | undefined)?.at ?? "");
      if (now !== mark.seen) store.clear();
      mark.seen = now;
    } catch {} // The page's own query reports a database problem.
    mark.at = Date.now();
    mark.busy = undefined;
  })());
}
/** Small in-memory cache. Admin changes call clearCache(). */
async function cached<T>(key: string, fn: () => Promise<T>, ttl = 300_000): Promise<T> {
  await follow();
  return remember(key, fn, ttl);
}
function remember<T>(key: string, fn: () => Promise<T>, ttl: number): Promise<T> {
  const hit = store.get(key);
  if (hit && Date.now() - hit.at < ttl) return hit.v as Promise<T>;
  if (store.size > 500) store.clear();
  const v = fn();
  store.set(key, { at: Date.now(), v });
  v.catch(() => store.delete(key));
  return v;
}
export async function clearCache() {
  store.clear();
  const value = { at: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}` };
  await db.insert(settings).values({ name: "changed", value }).onDuplicateKeyUpdate({ set: { value } }).catch(() => {});
}

export const getSettings = () =>
  cached("settings", async (): Promise<Settings> => {
    const [row] = await db.select().from(settings).where(eq(settings.name, "store"));
    return { ...DEFAULTS, ...((row?.value as Partial<Settings>) ?? {}) };
  });

/** Front page content: what was changed in the admin, on top of the starting values. */
export const getHome = () =>
  cached("home", async (): Promise<Home> => {
    const [row] = await db.select().from(settings).where(eq(settings.name, "home"));
    const h = { ...HOME, ...((row?.value as Partial<Home>) ?? {}) };
    // A section added in a later version appears at the end instead of getting lost.
    return { ...h, titles: { ...HOME.titles, ...h.titles }, order: [...h.order.filter((k) => HOME.order.includes(k)), ...HOME.order.filter((k: SectionKey) => !h.order.includes(k))] };
  });
/** Puts the present shipping amounts into a text. */
export const fill = (t: string, s: Settings) => t.replaceAll("{free}", rupees(s.freeAbove)).replaceAll("{homefree}", rupees(s.homeFreeAbove)).replaceAll("{state}", s.homeState).replaceAll("{shipping}", rupees(s.shippingFlat));

export const getMenu = () => cached("menu", () => db.select().from(menu).orderBy(asc(menu.id)));

const card = {
  id: products.id, name: products.name, slug: products.slug, mode: products.mode, price: products.price, regular: products.regular,
  options: products.options, images: products.images, minQty: products.minQty, inStock: products.inStock, sizeOption: products.sizeOption,
};
export type Card = Pick<typeof products.$inferSelect, keyof typeof card> & { rating?: number; reviews?: number };

async function withRatings(list: Card[]): Promise<Card[]> {
  if (!list.length) return list;
  const r = await db
    .select({ id: reviews.productId, avg: sql<string>`avg(${reviews.rating})`, n: sql<number>`count(*)` })
    .from(reviews)
    .where(and(eq(reviews.approved, true), inArray(reviews.productId, list.map((p) => p.id))))
    .groupBy(reviews.productId);
  const by = new Map(r.map((x) => [x.id, x]));
  return list.map((p) => ({ ...p, rating: Number(by.get(p.id)?.avg ?? 0), reviews: Number(by.get(p.id)?.n ?? 0) }));
}

export const bestSellers = (limit = 12) =>
  cached(`best:${limit}`, async () => withRatings(await db.select(card).from(products).where(and(eq(products.published, true), sql`${products.bestSeller} > 0`)).orderBy(desc(products.bestSeller)).limit(limit)));

export const productsBySlugs = (slugs: string[]) =>
  cached(`slugs:${slugs.join()}`, async () => {
    if (!slugs.length) return [];
    const rows = await withRatings(await db.select(card).from(products).where(and(eq(products.published, true), inArray(products.slug, slugs))));
    return slugs.map((s) => rows.find((r) => r.slug === s)).filter((x): x is Card => !!x);
  });

export const allProducts = () => cached("all", async () => withRatings(await db.select(card).from(products).where(eq(products.published, true)).orderBy(desc(products.bestSeller), asc(products.position))));

export async function searchProducts(q: string, limit = 60) {
  const words = q.trim().slice(0, 80).split(/\s+/).filter(Boolean).slice(0, 6);
  if (!words.length) return [];
  const esc = (w: string) => `%${w.replace(/[\\%_]/g, "\\$&")}%`;
  // Singular and plural both match ("shirts" finds "shirt").
  const where = words.map((w) => {
    const s = w.length > 3 ? w.replace(/s$/i, "") : w;
    return or(like(products.name, esc(s)), like(products.short, esc(s)));
  });
  return withRatings(
    await db.select(card).from(products).where(and(eq(products.published, true), ...where))
      .orderBy(sql`(${products.name} like ${esc(words[0].replace(/s$/i, ""))}) desc`, desc(products.bestSeller)).limit(limit),
  );
}

export const getCategory = (slug: string) =>
  cached(`cat:${slug}`, async () => {
    const [c] = await db.select().from(categories).where(eq(categories.slug, slug));
    if (!c) return null;
    const kids = await db.select({ id: categories.id }).from(categories).where(eq(categories.parentId, c.id));
    const ids = [c.id, ...kids.map((k) => k.id)];
    const rows = await db.selectDistinct({ ...card, best: products.bestSeller, pos: products.position }).from(products)
      .innerJoin(productCategories, eq(productCategories.productId, products.id))
      .where(and(eq(products.published, true), inArray(productCategories.categoryId, ids)))
      .orderBy(desc(products.bestSeller), asc(products.position));
    return { ...c, products: await withRatings(rows) };
  });

export const getProduct = (slug: string) =>
  cached(`product:${slug}`, async () => {
    const [p] = await db.select().from(products).where(and(eq(products.slug, slug), eq(products.published, true)));
    if (!p) return null;
    const [vars, cats, revs] = await Promise.all([
      db.select({ attrs: variations.attrs, price: variations.price, regular: variations.regular }).from(variations).where(eq(variations.productId, p.id)).orderBy(asc(variations.id)),
      db.select({ id: categories.id, name: categories.name, slug: categories.slug }).from(productCategories).innerJoin(categories, eq(categories.id, productCategories.categoryId)).where(eq(productCategories.productId, p.id)),
      db.select().from(reviews).where(and(eq(reviews.productId, p.id), eq(reviews.approved, true))).orderBy(desc(reviews.createdAt)).limit(50),
    ]);
    return { ...p, variations: vars, categories: cats, reviews: revs };
  });

export async function related(productId: number, cats: number[]) {
  if (!cats.length) return [];
  const rows = await db.selectDistinct({ ...card, best: products.bestSeller }).from(products)
    .innerJoin(productCategories, eq(productCategories.productId, products.id))
    .where(and(eq(products.published, true), ne(products.id, productId), inArray(productCategories.categoryId, cats)))
    .orderBy(desc(products.bestSeller)).limit(8);
  return withRatings(rows);
}

export const homeReviews = () =>
  cached("homeReviews", () =>
    db.select({ id: reviews.id, name: reviews.name, rating: reviews.rating, body: reviews.body, verified: reviews.verified, product: products.name, slug: products.slug, images: products.images })
      .from(reviews).innerJoin(products, eq(products.id, reviews.productId)).where(and(eq(reviews.approved, true), sql`${reviews.rating} >= 1`)).orderBy(desc(reviews.createdAt)).limit(12));

export const bannerCoupon = () =>
  cached("bannerCoupon", async () => {
    const [c] = await db.select().from(coupons).where(and(eq(coupons.active, true), eq(coupons.showInBanner, true), sql`(${coupons.expires} is null or ${coupons.expires} >= curdate())`)).limit(1);
    return c ?? null;
  });

export const getPage = (slug: string) => cached(`page:${slug}`, async () => (await db.select().from(pages).where(eq(pages.slug, slug)))[0] ?? null);
/** Today in India. An article with a later date waits until that day. */
export const today = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
export const getPosts = () => cached("posts", () => db.select().from(posts).where(and(eq(posts.published, true), sql`${posts.date} <= ${today()}`)).orderBy(desc(posts.date), desc(posts.id)), 60_000);
export const getPost = async (slug: string) => (await getPosts()).find((p) => p.slug === slug) ?? null;
/** An article that visitors cannot see yet, for the preview in the admin. */
export const getDraft = async (slug: string) => (await db.select().from(posts).where(eq(posts.slug, slug)))[0] ?? null;
