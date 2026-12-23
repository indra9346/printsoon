import type { Metadata } from "next";
import Link from "next/link";
import { Listing } from "@/components/listing";
import { PageHead } from "@/components/page-head";
import { allProducts, getMenu } from "@/lib/queries";
export const metadata: Metadata = { title: "All Products", alternates: { canonical: "/shop" } };
export default async function Page() {
  const [items, menu] = await Promise.all([allProducts(), getMenu()]);
  return <><PageHead title="All Products" sub="Every product can carry your logo, text or design." /><nav aria-label="Categories" className="wrap pt-6"><ul className="noscroll flex gap-2 overflow-x-auto">{menu.map((m) => <li key={m.id}><Link href={`/${m.slug}`} className="block whitespace-nowrap rounded-full border border-line px-4 py-2 text-[13px] font-semibold hover:border-brand hover:text-brand-dark">{m.label}</Link></li>)}</ul></nav><Listing items={items} /></>;
}
