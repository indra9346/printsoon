import type { Metadata } from "next";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { ExternalLink, FileText } from "lucide-react";
import { deletePage, savePage } from "@/app/actions/admin";
import { AForm, ConfirmButton } from "@/components/admin";
import { Suggest } from "@/components/admin-data";
import { Editor } from "@/components/admin-editor";
import { ProductChips } from "@/components/admin-products";
import { Head } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { FIXED } from "@/lib/fixed-pages";
import { pages } from "@/lib/schema";
export const metadata: Metadata = { title: "Page" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const raw = (await params).id, id = raw === "new" ? 0 : Number(raw) || -1;
  const [p] = await db.select().from(pages).where(eq(pages.id, id));
  if (id && !p) notFound();
  const goods = !p || !!p.products;
  return <div className="space-y-5"><Suggest /><Head icon={FileText} title={p?.title ?? "New page"} action={p && <Link href={`/${p.slug}`} target="_blank" className="btn-line"><ExternalLink className="size-4" />View</Link>}>{p?.slug === "faqs" ? "Every small heading is a question; the text under it is the answer." : ""}</Head>
    <AForm action={savePage} submit={p ? "Save" : "Add page"} className="panel space-y-5"><input type="hidden" name="id" value={id} /><div className="grid gap-4 sm:grid-cols-2"><div><label className="label" htmlFor="title">Title</label><input id="title" name="title" defaultValue={p?.title} className="field" /></div>{!p && <div><label className="label" htmlFor="slug">Web address</label><input id="slug" name="slug" placeholder="Made from the title" className="field" /></div>}</div>
      <Editor name="body" label={goods ? "Text above the products (optional)" : "Text"} value={p?.body ?? ""} />
      {goods && <div><p className="label">Products on this page</p><ProductChips name="products" value={p?.products ?? []} /></div>}</AForm>
    {p && !FIXED.includes(p.slug) && <form action={deletePage}><input type="hidden" name="id" value={p.id} /><ConfirmButton text={`Delete the page “${p.title}” for good? This cannot be undone.`} className="text-sm font-semibold text-red-700 underline">Delete this page</ConfirmButton></form>}</div>;
}
