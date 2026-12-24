import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { categories, menu, pages, posts, products } from "@/lib/schema";
/** Suggestions for the fields where an address or a product is chosen. */
export async function Suggest({ links = true }: { links?: boolean }) {
  const [p, m, g, c, b] = await Promise.all([db.select({ slug: products.slug, name: products.name }).from(products).where(eq(products.published, true)).orderBy(asc(products.name)), ...(links ? [db.select({ slug: menu.slug, name: menu.label }).from(menu), db.select({ slug: pages.slug, name: pages.title }).from(pages), db.select({ slug: categories.slug, name: categories.name }).from(categories), db.select({ slug: posts.slug, name: posts.title }).from(posts)] as const : [[], [], [], []] as const)]);
  return <><datalist id="products">{p.map((x) => <option key={x.slug} value={x.slug}>{x.name}</option>)}</datalist>
    {links && <datalist id="links"><option value="/shop">All products</option><option value="/quote">Request a quote</option><option value="/contact">Contact us</option><option value="/preview">Logo preview</option>{m.map((x) => <option key={x.slug} value={`/${x.slug}`}>{x.name}</option>)}{g.map((x) => <option key={x.slug} value={`/${x.slug}`}>{x.name}</option>)}{p.map((x) => <option key={x.slug} value={`/product/${x.slug}`}>{x.name}</option>)}{c.map((x) => <option key={x.slug} value={`/category/${x.slug}`}>{x.name}</option>)}{b.map((x) => <option key={x.slug} value={`/blog/${x.slug}`}>{x.name}</option>)}</datalist>}</>;
}
