import { look } from "@/lib/look";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageHead } from "@/components/page-head";
import { day } from "@/lib/format";
import { getPosts } from "@/lib/queries";
export const metadata: Metadata = { title: "Blog", alternates: { canonical: "/blog" } };
export default async function Page() {
  const posts = await getPosts();
  return <><PageHead title="Inside PrintSoon" sub="Branding ideas and product insights from our team." /><div className="wrap grid gap-6 py-10 sm:grid-cols-2 lg:grid-cols-3">{posts.map((p, i) => <Link key={p.id} href={`/blog/${p.slug}`} className={look(i, 2)}><span className="relative block aspect-[16/10] overflow-hidden">{p.image && <Image src={p.image} alt="" fill sizes="400px" className="ps-zoom object-cover" />}</span><span className="block p-5"><span className="text-xs text-muted">{day(p.date)}</span><b className="mt-1 block ps-name text-lg">{p.title}</b><span className="mt-2 line-clamp-3 text-sm leading-6 text-ink">{p.excerpt}</span></span></Link>)}</div></>;
}
