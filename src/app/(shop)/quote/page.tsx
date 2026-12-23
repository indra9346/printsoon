import type { Metadata } from "next";
import { MessageForm } from "@/components/forms";
import { PageHead } from "@/components/page-head";
export const metadata: Metadata = { title: "Request a Quote", alternates: { canonical: "/quote" } };
export default async function Page({ searchParams }: { searchParams: Promise<{ product?: string | string[] }> }) {
  const p = (await searchParams).product;
  return <><PageHead title="Request a Quote" sub="For bulk orders, custom sizes and products without a listed price." /><div className="wrap max-w-xl py-10"><div className="panel"><MessageForm kind="quote" product={(Array.isArray(p) ? p[0] : p)?.slice(0, 255)} /></div></div></>;
}
