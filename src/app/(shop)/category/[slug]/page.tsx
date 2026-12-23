import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Listing } from "@/components/listing";
import { PageHead } from "@/components/page-head";
import { getCategory } from "@/lib/queries";
type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const c = await getCategory((await params).slug);
  return c ? { title: c.name, description: `Order custom ${c.name} printed with your logo from PrintSoon.`, alternates: { canonical: `/category/${c.slug}` } } : {};
}
export default async function Page({ params }: P) {
  const c = await getCategory((await params).slug);
  if (!c) notFound();
  return <><PageHead title={c.name} trail={[["/shop", "Shop"]]} /><Listing items={c.products} /></>;
}
