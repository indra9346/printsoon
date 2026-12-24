import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { ExternalLink, Newspaper } from "lucide-react";
import { deletePost, savePost } from "@/app/actions/admin";
import { AForm, ConfirmButton, ImagePicker } from "@/components/admin";
import { Suggest } from "@/components/admin-data";
import { Editor } from "@/components/admin-editor";
import { ProductChips } from "@/components/admin-products";
import { Head, Tag } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { today } from "@/lib/queries";
import { posts } from "@/lib/schema";
export const metadata: Metadata = { title: "Article" };
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ made?: string }> }) {
  const me = await requireAdmin();
  const raw = (await params).id, id = raw === "new" ? 0 : Number(raw) || -1;
  const [[p], had] = await Promise.all([db.select().from(posts).where(eq(posts.id, id)), db.select({ c: posts.category, a: posts.author }).from(posts).orderBy(desc(posts.id))]);
  if (id && !p) notFound();
  const cats = [...new Set(["Printing tips", "Branding ideas", "Product guides", "Company news", ...had.map((x) => x.c)].filter(Boolean))];
  const state = !p?.published ? "draft" : p.date > today() ? "waiting" : "live";
  return <div className="space-y-5"><Suggest /><Head icon={Newspaper} title={p ? p.title : "New article"} action={p && <><Tag tone={state === "live" ? "good" : state === "waiting" ? "info" : "wait"}>{state === "live" ? "On the website" : state === "waiting" ? "Scheduled" : "Draft"}</Tag><Link href={`/blog/${p.slug}`} target="_blank" className="btn-line"><ExternalLink className="size-4" />{state === "live" ? "View" : "Preview"}</Link></>}>{p ? "" : "Write it here the way it will look. Save it as a draft until it is ready."}</Head>
    {(await searchParams).made && <p role="status" className="rounded-xl bg-green-50 p-3 text-sm font-semibold text-green-800">{p?.published ? "Published." : "Saved as a draft. Visitors do not see it."}</p>}
    <AForm action={savePost} className="space-y-5" buttons={<div className="sticky bottom-0 z-10 flex flex-wrap gap-3 border-t border-line bg-white/95 px-4 py-3 sm:rounded-xl sm:border"><button name="do" value="publish" className="btn-brand">{p?.published ? "Save changes" : "Publish"}</button><button name="do" value="draft" className="btn-line">{p?.published ? "Take off the website" : "Save as draft"}</button></div>}><input type="hidden" name="id" value={id} />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]"><div className="panel space-y-5"><div><label className="label" htmlFor="title">Title</label><input id="title" name="title" defaultValue={p?.title} placeholder="How to choose the right visiting card" className="field !text-lg !font-bold" /></div><Editor name="body" label="Article" value={p?.body ?? ""} /></div>
        <div className="space-y-5"><section className="panel space-y-4"><div><p className="label">Main picture</p><ImagePicker name="image" single value={p?.image ? [p.image] : []} /></div><div><label className="label" htmlFor="excerpt">Summary</label><textarea id="excerpt" name="excerpt" rows={4} defaultValue={p?.excerpt} className="field" /><p className="mt-1 text-xs text-muted">Shown on the blog page and in Google. Left empty, the first words of the article are used.</p></div></section>
          <section className="panel space-y-4"><div><label className="label" htmlFor="category">Topic</label><input id="category" name="category" list="topics" defaultValue={p?.category} className="field" /><datalist id="topics">{cats.map((c) => <option key={c} value={c} />)}</datalist></div><div><label className="label" htmlFor="author">Written by</label><input id="author" name="author" defaultValue={p ? p.author : me.name} className="field" /></div><div><label className="label" htmlFor="date">Date</label><input id="date" type="date" name="date" defaultValue={p?.date ?? today()} className="field" /><p className="mt-1 text-xs text-muted">With a later date, a published article appears by itself on that day.</p></div><div><label className="label" htmlFor="slug">Web address (after /blog/)</label><input id="slug" name="slug" defaultValue={p?.slug} placeholder="Made from the title" className="field" /></div></section>
          <section className="panel"><p className="label">Products under the article</p><ProductChips name="products" value={p?.products ?? []} /></section></div></div></AForm>
    {p && <form action={deletePost}><input type="hidden" name="id" value={p.id} /><ConfirmButton text={`Delete “${p.title}” for good? This cannot be undone.`} className="text-sm font-semibold text-red-700 underline">Delete this article</ConfirmButton></form>}</div>;
}
