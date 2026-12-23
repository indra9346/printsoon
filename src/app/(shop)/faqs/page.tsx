import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { PageHead } from "@/components/page-head";
import { getPage } from "@/lib/queries";
export const metadata: Metadata = { title: "Frequently Asked Questions", alternates: { canonical: "/faqs" } };
export default async function Page() {
  const p = await getPage("faqs");
  if (!p) notFound();
  const items = p.body.split("<h3>").slice(1).map((s) => s.split("</h3>"));
  return <><PageHead title="Frequently Asked Questions" /><div className="wrap max-w-3xl space-y-3 py-10">{items.map(([q, a], i) => <details key={i} className="group rounded-xl border border-line"><summary className="flex list-none items-center justify-between gap-4 p-4 font-semibold"><span dangerouslySetInnerHTML={{ __html: q }} /><ChevronDown className="size-5 shrink-0 transition group-open:rotate-180" /></summary><div className="rich px-4 pb-4 !text-sm" dangerouslySetInnerHTML={{ __html: a }} /></details>)}<p className="pt-6 text-center">Need more help? <Link href="/contact" className="font-bold text-brand-dark underline">Contact us</Link></p></div></>;
}
