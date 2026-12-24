// Short addresses carried over from WordPress: menu groups, landing pages, policies and old product links.
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { Listing } from "@/components/listing";
import { PageHead } from "@/components/page-head";
import { getCategory, getMenu, getPage, getProduct, productsBySlugs } from "@/lib/queries";
import { plain } from "@/lib/format";
type P = { params: Promise<{ slug: string }> };
async function find(slug: string) {
  const m = (await getMenu()).find((x) => x.slug === slug);
  if (m) return { title: m.label, slugs: m.items.map((i) => i.slug), body: "" };
  const p = await getPage(slug);
  return p && { title: p.title, slugs: p.products, body: p.body };
}
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const f = await find(slug);
  if (!f) return {};
  return { title: f.title, description: f.slugs ? `${f.title} printed with your logo. Order online from PrintSoon with design support and delivery across India.` : plain(f.body).slice(0, 155), alternates: { canonical: `/${slug}` } };
}
export default async function Page({ params }: P) {
  const { slug } = await params;
  const f = await find(slug);
  if (!f) {
    if (await getProduct(slug)) permanentRedirect(`/product/${slug}`);
    if (await getCategory(slug)) permanentRedirect(`/category/${slug}`);
    notFound();
  }
  return <><PageHead title={f.title} trail={f.slugs ? [["/shop", "Shop"]] : []} />{f.slugs ? <>{f.body && <div className="wrap max-w-3xl pt-8"><div className="rich" dangerouslySetInnerHTML={{ __html: f.body }} /></div>}<Listing items={await productsBySlugs(f.slugs)} /></> : <div className="wrap max-w-3xl py-10"><div className="rich" dangerouslySetInnerHTML={{ __html: f.body }} /></div>}</>;
}
