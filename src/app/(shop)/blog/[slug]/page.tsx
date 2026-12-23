import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { JsonLd, PageHead } from "@/components/page-head";
import { day } from "@/lib/format";
import { getPost } from "@/lib/queries";
type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await getPost((await params).slug);
  return p ? { title: p.title, description: p.excerpt.slice(0, 155), alternates: { canonical: `/blog/${p.slug}` } } : {};
}
export default async function Page({ params }: P) {
  const p = await getPost((await params).slug);
  if (!p) notFound();
  return <><JsonLd data={{ "@context": "https://schema.org", "@type": "BlogPosting", headline: p.title, datePublished: p.date, publisher: { "@type": "Organization", name: "PrintSoon" } }} /><PageHead title={p.title} sub={day(p.date)} trail={[["/blog", "Blog"]]} /><article className="wrap max-w-3xl py-10">{p.image && <span className="relative mb-8 block aspect-[16/9] overflow-hidden rounded-3xl"><Image src={p.image} alt="" fill priority sizes="768px" className="object-cover" /></span>}<div className="rich" dangerouslySetInnerHTML={{ __html: p.body }} /></article></>;
}
