import Image from "next/image";
import Link from "next/link";
import { asc } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { rupees } from "@/lib/format";
import { products } from "@/lib/schema";
const SHOW: Record<string, string> = { "": "All products", quote: "Without a price", hidden: "Hidden", out: "Out of stock", noimage: "Without a picture" };
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; show?: string }> }) {
  await requireAdmin();
  const s = await searchParams, q = String(s.q ?? "").trim().toLowerCase(), show = String(s.show ?? "");
  const all = await db.select({ id: products.id, name: products.name, mode: products.mode, price: products.price, images: products.images, inStock: products.inStock, published: products.published }).from(products).orderBy(asc(products.name));
  const rows = all.filter((p) => (!q || p.name.toLowerCase().includes(q)) && (show === "quote" ? p.mode === "quote" : show === "hidden" ? !p.published : show === "out" ? !p.inStock : show === "noimage" ? !p.images.length : true));
  return <div className="space-y-5"><div className="flex items-center justify-between"><h1 className="text-2xl font-bold">Products</h1><Link href="/admin/products/new" className="btn-brand">Add product</Link></div><form className="flex flex-wrap gap-3"><input name="q" aria-label="Search products" defaultValue={q} placeholder="Product name" className="field max-w-sm" /><select name="show" aria-label="Show" defaultValue={show} className="field max-w-52">{Object.entries(SHOW).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select><button className="btn-navy">Search</button></form>
    <ul className="panel divide-y divide-line !py-1">{rows.map((p) => <li key={p.id}><Link href={`/admin/products/${p.id}`} className="flex items-center gap-4 py-3 text-sm hover:text-brand-dark"><span className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-mist">{p.images[0] && <Image src={p.images[0]} alt="" fill sizes="48px" className="object-cover" />}</span><b className="flex-1">{p.name}</b>{!p.published && <span className="rounded bg-line px-2 py-1 text-xs">Hidden</span>}{!p.inStock && <span className="rounded bg-red-50 px-2 py-1 text-xs text-red-700">Out of stock</span>}<span>{p.mode === "quote" || !p.price ? "Quote" : `from ${rupees(p.price)}`}</span></Link></li>)}{!rows.length && <li className="py-6 text-center text-muted">No products match.</li>}</ul></div>;
}
