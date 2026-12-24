import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { desc } from "drizzle-orm";
import { Newspaper, PenLine } from "lucide-react";
import { Empty, Head, Tabs, Tag } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { day } from "@/lib/format";
import { today } from "@/lib/queries";
import { posts } from "@/lib/schema";
export const metadata: Metadata = { title: "Blog" };
export default async function Page({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  await requireAdmin();
  const show = (await searchParams).show ?? "", now = today();
  const all = (await db.select().from(posts).orderBy(desc(posts.date), desc(posts.id))).map((p) => ({ ...p, state: !p.published ? "draft" : p.date > now ? "waiting" : "live" }));
  const rows = all.filter((p) => !show || p.state === show), n = (s: string) => all.filter((p) => p.state === s).length;
  return <div className="space-y-5"><Head icon={Newspaper} title="Blog" action={<Link href="/admin/blog/new" className="btn-brand"><PenLine className="size-4" />Write an article</Link>}>Articles help customers find you on Google and show what you can print.</Head>
    <Tabs at={show ? `/admin/blog?show=${show}` : "/admin/blog"} items={[["/admin/blog", "All", all.length], ["/admin/blog?show=live", "On the website", n("live")], ["/admin/blog?show=waiting", "Scheduled", n("waiting")], ["/admin/blog?show=draft", "Drafts", n("draft")]]} />
    {rows.length ? <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{rows.map((p) => <li key={p.id} className="panel flex flex-col overflow-hidden !p-0"><Link href={`/admin/blog/${p.id}`} className="group block flex-1"><span className="relative grid aspect-[16/9] place-items-center bg-(--tint) text-sm text-muted">{p.image ? <Image src={p.image} alt="" fill sizes="400px" className="object-cover" /> : "No picture yet"}</span><span className="block p-4"><span className="flex items-center justify-between gap-2 text-[13px] text-muted">{day(p.date)}<Tag tone={p.state === "live" ? "good" : p.state === "waiting" ? "info" : "wait"}>{p.state === "live" ? "On the website" : p.state === "waiting" ? "Scheduled" : "Draft"}</Tag></span><b className="mt-2 block leading-6 group-hover:underline">{p.title}</b>{p.category && <span className="text-[13px] text-muted">{p.category}</span>}</span></Link><p className="flex gap-4 border-t border-line px-4 py-3 text-sm"><Link href={`/admin/blog/${p.id}`} className="adm-open">Edit</Link><Link href={`/blog/${p.slug}`} target="_blank" className="adm-open">{p.state === "live" ? "View" : "Preview"}</Link></p></li>)}</ul> : <Empty>{all.length ? "No articles in this list." : "No articles yet. Write the first one."}</Empty>}</div>;
}
