import Link from "next/link";
import { asc, desc } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { pages, posts } from "@/lib/schema";
export default async function Page() {
  await requireAdmin();
  const [pg, ps] = await Promise.all([db.select({ id: pages.id, title: pages.title }).from(pages).orderBy(asc(pages.title)), db.select({ id: posts.id, title: posts.title }).from(posts).orderBy(desc(posts.date))]);
  const L = ({ kind, rows }: { kind: string; rows: { id: number; title: string }[] }) => <ul className="panel divide-y divide-line !py-1">{rows.map((r) => <li key={r.id}><Link href={`/admin/content/${kind}/${r.id}`} className="block py-3 text-sm font-semibold hover:text-brand-dark">{r.title}</Link></li>)}</ul>;
  return <div className="grid gap-8 lg:grid-cols-2"><section><h1 className="mb-4 text-2xl font-bold">Pages</h1><L kind="page" rows={pg} /></section><section><div className="mb-4 flex items-center justify-between"><h2 className="text-2xl font-bold">Blog</h2><Link href="/admin/content/post/new" className="font-semibold text-brand-dark underline">Write an article</Link></div><L kind="post" rows={ps} /></section></div>;
}
