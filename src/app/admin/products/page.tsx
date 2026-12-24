import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { asc } from "drizzle-orm";
import { Package, Plus } from "lucide-react";
import { BestScore, ProductSwitch } from "@/components/admin-actions";
import { Empty, Head, Pager, Tabs, Tag } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { rupees } from "@/lib/format";
import { categories, productCategories, products } from "@/lib/schema";
export const metadata: Metadata = { title: "Products" };
const PER = 40;
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const s = await searchParams, q = String(s.q ?? "").trim().toLowerCase(), show = String(s.show ?? ""), cat = Number(s.cat) || 0, page = Math.max(1, parseInt(s.page ?? "1", 10) || 1);
  const [all, cats, links] = await Promise.all([db.select({ id: products.id, name: products.name, mode: products.mode, price: products.price, images: products.images, inStock: products.inStock, published: products.published, best: products.bestSeller, wpId: products.wpId, follow: products.followWp }).from(products).orderBy(asc(products.name)), db.select().from(categories).orderBy(asc(categories.name)), cat ? db.select().from(productCategories) : []]);
  const kids = cats.filter((c) => c.id === cat || c.parentId === cat).map((c) => c.id), within = new Set(links.filter((l) => kids.includes(l.categoryId)).map((l) => l.productId));
  const base = all.filter((p) => (!q || p.name.toLowerCase().includes(q)) && (!cat || within.has(p.id)));
  const T: [string, string, (p: (typeof all)[number]) => boolean][] = [["", "All", () => true], ["best", "Best sellers", (p) => p.best > 0], ["quote", "Without a price", (p) => p.mode === "quote"], ["out", "Out of stock", (p) => !p.inStock], ["noimage", "Without a picture", (p) => !p.images.length], ["hidden", "Hidden", (p) => !p.published], ["own", "Different from WordPress", (p) => !p.wpId || !p.follow]];
  const rows = base.filter((T.find(([k]) => k === show) ?? T[0])[2]);
  if (show === "best") rows.sort((a, b) => b.best - a.best);
  const link = (x: Record<string, string>) => { const u = new URLSearchParams(Object.entries({ q, show, cat: cat ? String(cat) : "", ...x }).filter(([, v]) => v)); return `/admin/products${u.size ? `?${u}` : ""}`; };
  return <div className="space-y-5"><Head icon={Package} title="Products" action={<Link href="/admin/products/new" className="btn-brand"><Plus className="size-4" />Add product</Link>}>Open a product to change its text, pictures and prices. The switch shows or hides it at once.</Head>
    <Tabs at={link({})} items={T.map(([k, t, f]) => [link({ show: k }), t, base.filter(f).length])} />
    <form className="flex flex-wrap gap-3">{show && <input type="hidden" name="show" value={show} />}<input name="q" aria-label="Search products" defaultValue={q} placeholder="Product name" className="field max-w-sm" /><select name="cat" aria-label="Category" defaultValue={cat || ""} className="field max-w-64"><option value="">All categories</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select><button className="btn-navy">Search</button></form>
    <section className="panel">{rows.length ? <div className="relative overflow-x-auto"><table><thead><tr><th>Product</th><th>Price</th><th>WordPress</th><th>Best seller score</th><th>On the website</th></tr></thead><tbody>{rows.slice((page - 1) * PER, page * PER).map((p) => <tr key={p.id}><td className="min-w-[240px]"><Link href={`/admin/products/${p.id}`} className="flex items-center gap-3 font-semibold hover:underline"><span className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-mist">{p.images[0] && <Image src={p.images[0]} alt="" fill sizes="48px" className="object-cover" />}</span><span>{p.name}{!p.inStock && <span className="mt-0.5 block"><Tag tone="bad">Out of stock</Tag></span>}</span></Link></td><td className="whitespace-nowrap">{p.mode === "quote" || !p.price ? <Tag tone="wait">Quote</Tag> : <>{p.mode === "variant" && "from "}<b>{rupees(p.price)}</b></>}</td><td><Tag tone={!p.wpId ? "plain" : p.follow ? "good" : "wait"}>{!p.wpId ? "Only here" : p.follow ? "Same" : "Changed here"}</Tag></td><td><BestScore key={p.best} id={p.id} name={p.name} value={p.best} /></td><td><ProductSwitch id={p.id} name={p.name} on={p.published} /></td></tr>)}</tbody></table></div> : <Empty>No products match. Clear the search to see all of them.</Empty>}</section>
    <Pager page={page} more={rows.length > page * PER} link={(p) => link({ page: String(p) })} /></div>;
}
