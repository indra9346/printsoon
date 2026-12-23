import type { Metadata } from "next";
import Link from "next/link";
import { Listing } from "@/components/listing";
import { PageHead } from "@/components/page-head";
import { searchProducts } from "@/lib/queries";
export const metadata: Metadata = { title: "Search", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw ?? "").slice(0, 80);
  const items = await searchProducts(q);
  return <><PageHead title={q ? `Results for “${q}”` : "Search"} />{items.length ? <Listing items={items} /> : <div className="wrap py-16 text-center"><p className="mb-6 text-lg">{q ? "We could not find a matching product. We may still be able to print it for you." : "Type a product name in the search box above."}</p><div className="flex flex-wrap justify-center gap-3"><Link href="/quote" className="btn-brand">Request a quote</Link><Link href="/shop" className="btn-line">Browse all products</Link></div></div>}</>;
}
