import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { saveContent } from "@/app/actions/admin";
import { AForm, ImagePicker } from "@/components/admin";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { pages, posts } from "@/lib/schema";
export default async function Page({ params }: { params: Promise<{ kind: string; id: string }> }) {
  await requireAdmin();
  const { kind, id: raw } = await params, id = raw === "new" ? 0 : Number(raw) || -1;
  if (!["page", "post"].includes(kind) || (kind === "page" && !id)) notFound();
  const [pg] = kind === "page" ? await db.select().from(pages).where(eq(pages.id, id)) : [];
  const [po] = kind === "post" ? await db.select().from(posts).where(eq(posts.id, id)) : [];
  if (id && !pg && !po) notFound();
  const c = pg ?? po;
  return <div className="space-y-5"><h1 className="text-2xl font-bold">{c?.title ?? "New article"}</h1><AForm action={saveContent} className="panel space-y-4"><input type="hidden" name="kind" value={kind} /><input type="hidden" name="id" value={id} /><div><label className="label" htmlFor="title">Title</label><input id="title" name="title" defaultValue={c?.title} className="field" /></div>
    {kind === "post" && <><div className="grid gap-4 sm:grid-cols-2"><div><label className="label" htmlFor="slug">Web address (after /blog/)</label><input id="slug" name="slug" defaultValue={po?.slug} className="field" /></div><div><label className="label" htmlFor="date">Date</label><input id="date" type="date" name="date" defaultValue={po?.date ?? new Date().toISOString().slice(0, 10)} className="field" /></div></div><div><p className="label">Picture</p><ImagePicker name="image" single value={po?.image ? [po.image] : []} /></div><div><label className="label" htmlFor="excerpt">Summary</label><textarea id="excerpt" name="excerpt" rows={2} defaultValue={po?.excerpt} className="field" /></div></>}
    {pg?.products && <div><label className="label" htmlFor="products">Products on this page, one address per line</label><textarea id="products" name="products" rows={8} defaultValue={pg.products.join("\n")} className="field" /></div>}
    <div className={pg?.products ? "hidden" : ""}><label className="label" htmlFor="body">Text (HTML allowed, for example &lt;p&gt; and &lt;h2&gt;)</label><textarea id="body" name="body" rows={18} defaultValue={c?.body} className="field font-mono !text-sm" /></div>
    {kind === "post" && <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="published" defaultChecked={po?.published ?? false} className="size-4 accent-brand" />Show on website</label>}</AForm></div>;
}
