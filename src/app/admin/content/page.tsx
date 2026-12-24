import type { Metadata } from "next";
import Link from "next/link";
import { asc } from "drizzle-orm";
import { FileText, Plus } from "lucide-react";
import { Head } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { pages } from "@/lib/schema";
export const metadata: Metadata = { title: "Pages" };
export default async function Page() {
  await requireAdmin();
  const all = await db.select({ id: pages.id, title: pages.title, slug: pages.slug, products: pages.products }).from(pages).orderBy(asc(pages.title));
  const L = ({ title, text, rows }: { title: string; text: string; rows: typeof all }) => <section className="panel"><h2 className="text-lg font-bold">{title}</h2><p className="mb-2 text-sm text-muted">{text}</p><ul>{rows.map((r) => <li key={r.id} className="border-t border-line"><Link href={`/admin/content/${r.id}`} className="block py-2.5 text-sm hover:underline"><b>{r.title}</b><span className="block text-[13px] text-muted">/{r.slug}{r.products && `, ${r.products.length} products`}</span></Link></li>)}</ul></section>;
  return <div className="space-y-5"><Head icon={FileText} title="Pages" action={<Link href="/admin/content/new" className="btn-brand"><Plus className="size-4" />Add page</Link>}>Information pages and pages that show a chosen set of products.</Head><div className="grid items-start gap-5 lg:grid-cols-2"><L title="Information" text="About us, policies and questions." rows={all.filter((p) => !p.products)} /><L title="Product collections" text="Pages such as Startup Branding." rows={all.filter((p) => p.products)} /></div></div>;
}
