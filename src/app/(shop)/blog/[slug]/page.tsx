import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { JsonLd, PageHead } from "@/components/page-head";
import { Grid } from "@/components/product-card";
import { Share } from "@/components/share";
import { currentUser } from "@/lib/auth";
import { day, minutes, plain } from "@/lib/format";
import { look } from "@/lib/look";
import { siteUrl } from "@/lib/mail";
import { getDraft, getPost, getPosts, productsBySlugs } from "@/lib/queries";
type P = { params: Promise<{ slug: string }> };
/** Visitors get published articles. The shop owner also sees drafts here. */
async function find(slug: string) {
  const p = await getPost(slug);
  if (p) return { p, draft: false };
  const d = (await currentUser())?.role === "admin" ? await getDraft(slug) : null;
  return d && { p: d, draft: true };
}
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const f = await find((await params).slug);
  if (!f) return {};
  const { p } = f, description = p.excerpt.slice(0, 155);
  return { title: p.title, description, alternates: { canonical: `/blog/${p.slug}` }, robots: f.draft ? { index: false } : undefined, openGraph: { type: "article", title: p.title, description, publishedTime: p.date, images: p.image ? [p.image] : undefined } };
}
export default async function Page({ params }: P) {
  const f = await find((await params).slug);
  if (!f) notFound();
  const { p, draft } = f, url = `${siteUrl()}/blog/${p.slug}`;
  const [goods, all] = await Promise.all([productsBySlugs((p.products ?? []).slice(0, 8)), getPosts()]);
  const parts: { id: string; text: string }[] = [];
  // Every heading gets an address, so the list of contents can jump to it.
  const body = p.body.replace(/<h2>([\s\S]*?)<\/h2>/g, (m, t: string) => { const text = plain(t); if (!text) return m; const id = `part-${parts.length + 1}`; parts.push({ id, text }); return `<h2 id="${id}">${t}</h2>`; });
  const more = all.filter((x) => x.id !== p.id).sort((a, b) => Number(b.category === p.category) - Number(a.category === p.category)).slice(0, 3);
  return <>
    <JsonLd data={{ "@context": "https://schema.org", "@type": "BlogPosting", headline: p.title, description: p.excerpt, datePublished: p.date, mainEntityOfPage: url, ...(p.image ? { image: siteUrl() + p.image } : {}), author: { "@type": p.author ? "Person" : "Organization", name: p.author || "PrintSoon" }, publisher: { "@type": "Organization", name: "PrintSoon" } }} />
    {draft && <p className="bg-amber-100 px-4 py-3 text-center text-sm font-semibold text-amber-950">Only you can see this preview. The article is not on the website yet.</p>}
    <PageHead title={p.title} sub={<>{day(p.date)}{p.author && `, by ${p.author}`}, {minutes(p.body)} min read</>} trail={[["/blog", "Blog"]]} />
    <div className="wrap grid items-start gap-8 py-8 sm:py-10 lg:grid-cols-[minmax(0,1fr)_280px]">
      <article className="min-w-0">{p.image && <span className="relative mb-7 block aspect-[16/9] overflow-hidden rounded-3xl"><Image src={p.image} alt="" fill priority sizes="(max-width:1024px) 94vw, 860px" className="object-cover" /></span>}<div className="rich ps-article max-w-[72ch]" dangerouslySetInnerHTML={{ __html: body }} /></article>
      <aside className="space-y-5 lg:sticky lg:top-36">
        {parts.length > 1 && <nav aria-label="In this article" className="panel max-lg:hidden"><h2 className="mb-2 font-bold">In this article</h2><ol className="space-y-2 text-sm">{parts.map((x) => <li key={x.id}><a href={`#${x.id}`} className="hover:text-brand-dark hover:underline">{x.text}</a></li>)}</ol></nav>}
        <section className="panel"><h2 className="mb-3 font-bold">Share this article</h2><Share title={p.title} url={url} /></section>
        <section className="panel"><h2 className="font-bold">Have something to print?</h2><p className="my-2 text-sm leading-6 text-ink">Tell us what you need. We help with the design and send a price.</p><Link href="/quote" className="btn-brand w-full">Request a quote<ArrowRight className="size-4" /></Link></section>
      </aside>
    </div>
    {goods.length > 0 && <section className="wrap pb-10"><h2 className="ps-title mb-6"><span className="ps-text">Products in this article</span></h2><Grid items={goods} /></section>}
    {more.length > 0 && <section className="wrap pb-14"><h2 className="ps-title mb-6"><span className="ps-text">Keep reading</span></h2><ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{more.map((x, i) => <li key={x.id}><Link href={`/blog/${x.slug}`} className={`${look(i, 3)} block h-full`}><span className="relative block aspect-[16/10] overflow-hidden">{x.image && <Image src={x.image} alt="" fill sizes="400px" className="ps-zoom object-cover" />}</span><span className="block p-5"><span className="text-[13px] text-muted">{day(x.date)}</span><b className="ps-name mt-1 block leading-6">{x.title}</b></span></Link></li>)}</ul></section>}
  </>;
}
