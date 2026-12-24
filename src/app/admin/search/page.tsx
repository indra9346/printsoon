import type { Metadata } from "next";
import Link from "next/link";
import { desc, like, or, sql } from "drizzle-orm";
import { Search } from "lucide-react";
import { Empty, Head } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { orders, pages, posts, products } from "@/lib/schema";
import { OrderTable } from "../orders/table";
export const metadata: Metadata = { title: "Search" };
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin();
  const q = String((await searchParams).q ?? "").trim().slice(0, 80), t = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  const [o, p, b, g] = q ? await Promise.all([
    db.select().from(orders).where(or(like(orders.number, t), like(orders.email, t), like(orders.phone, t), sql`json_unquote(json_extract(${orders.address}, '$.name')) like ${t}`)).orderBy(desc(orders.createdAt)).limit(20),
    db.select({ id: products.id, name: products.name }).from(products).where(like(products.name, t)).orderBy(desc(products.bestSeller)).limit(30), db.select({ id: posts.id, name: posts.title }).from(posts).where(like(posts.title, t)).limit(20), db.select({ id: pages.id, name: pages.title }).from(pages).where(like(pages.title, t)).limit(20),
  ]) : [[], [], [], []];
  const L = ({ title, to, rows }: { title: string; to: string; rows: { id: number; name: string }[] }) => rows.length > 0 && <section className="panel"><h2 className="mb-1 text-lg font-bold">{title}</h2><ul className="gap-x-8 sm:columns-2">{rows.map((r) => <li key={r.id}><Link href={`${to}/${r.id}`} className="block py-1.5 text-sm font-semibold hover:underline">{r.name}</Link></li>)}</ul></section>;
  return <div className="space-y-6"><Head icon={Search} title={q ? `Results for “${q}”` : "Search"}>Orders are found by number, name, email or phone.</Head>{!o.length && !p.length && !b.length && !g.length && <Empty>Nothing matches. Try fewer letters.</Empty>}{o.length > 0 && <section className="panel"><h2 className="mb-1 text-lg font-bold">Orders</h2><OrderTable rows={o} /></section>}<L title="Products" to="/admin/products" rows={p} /><L title="Articles" to="/admin/blog" rows={b} /><L title="Pages" to="/admin/content" rows={g} /></div>;
}
