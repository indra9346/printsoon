import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { PageHead } from "@/components/page-head";
import { day, minutes } from "@/lib/format";
import { look } from "@/lib/look";
import { getPosts } from "@/lib/queries";
export const metadata: Metadata = { title: "Blog", description: "Printing tips, branding ideas and product guides from the PrintSoon team.", alternates: { canonical: "/blog" } };
export default async function Page({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const all = await getPosts(), topic = String((await searchParams).topic ?? "");
  const topics = [...new Set(all.map((p) => p.category).filter(Boolean))], posts = topics.includes(topic) ? all.filter((p) => p.category === topic) : all;
  const [first, ...rest] = posts;
  const Facts = ({ p }: { p: (typeof all)[number] }) => <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">{p.category && <b className="rounded-full bg-white px-3 py-1 text-(--at) shadow-[0_0_0_1px_rgb(124_58_237/.18)]">{p.category}</b>}<span>{day(p.date)}</span><span className="inline-flex items-center gap-1"><Clock className="size-3.5" />{minutes(p.body)} min read</span></span>;
  return <><PageHead title="Inside PrintSoon" sub="Printing tips, branding ideas and product guides from our team." />
    <div className="wrap space-y-7 py-8 sm:py-10">
      {topics.length > 1 && <nav aria-label="Topics" className="noscroll flex gap-2 overflow-x-auto p-1">{["", ...topics].map((t) => { const here = t === (topics.includes(topic) ? topic : ""); return <Link key={t} href={t ? `/blog?topic=${encodeURIComponent(t)}` : "/blog"} aria-current={here ? "page" : undefined} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${here ? "bg-brand-dark text-white" : "bg-white text-navy shadow-[0_0_0_1.5px_rgb(124_58_237/.25)]"}`}>{t || "All articles"}</Link>; })}</nav>}
      {first && <Link href={`/blog/${first.slug}`} className={`${look(0, 2)} grid items-center md:grid-cols-[1.15fr_1fr]`}><span className="relative block aspect-[16/10] overflow-hidden md:aspect-auto md:h-full md:min-h-[340px]">{first.image && <Image src={first.image} alt="" fill priority sizes="(max-width:768px) 94vw, 640px" className="ps-zoom object-cover" />}</span><span className="block space-y-3 p-5 sm:p-9"><Facts p={first} /><b className="ps-name block text-2xl font-extrabold leading-tight sm:text-[32px]">{first.title}</b><span className="line-clamp-4 leading-7 text-ink">{first.excerpt}</span><span className="inline-flex items-center gap-2 font-bold text-(--at)">Read the article<ArrowRight className="size-4" /></span></span></Link>}
      {rest.length > 0 && <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{rest.map((p, i) => <li key={p.id}><Link href={`/blog/${p.slug}`} className={`${look(i + 1, 2)} flex h-full flex-col`}><span className="relative block aspect-[16/10] overflow-hidden">{p.image && <Image src={p.image} alt="" fill sizes="(max-width:640px) 94vw, 400px" className="ps-zoom object-cover" />}</span><span className="flex flex-1 flex-col gap-2.5 p-5"><Facts p={p} /><b className="ps-name block text-lg leading-6">{p.title}</b><span className="line-clamp-3 text-sm leading-6 text-ink">{p.excerpt}</span></span></Link></li>)}</ul>}
      {!first && <p className="py-16 text-center text-muted">New articles are on their way.</p>}
    </div></>;
}
