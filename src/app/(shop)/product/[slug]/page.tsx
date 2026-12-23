import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronDown, Info, PenLine, Star, Truck, UserRoundCheck } from "lucide-react";
import { Carousel } from "@/components/carousel";
import { Configurator } from "@/components/configurator";
import { ReviewForm } from "@/components/forms";
import { Gallery } from "@/components/gallery";
import { JsonLd } from "@/components/page-head";
import { ProductCard, Stars } from "@/components/product-card";
import { WishButton } from "@/components/store";
import { currentUser } from "@/lib/auth";
import { day, plain, rupees } from "@/lib/format";
import { getProduct, getSettings, related } from "@/lib/queries";
import { look } from "@/lib/look";
import { siteUrl } from "@/lib/mail";
type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  if (!p) return {};
  return { title: p.name, description: (plain(p.short) || plain(p.description)).slice(0, 155), alternates: { canonical: `/product/${p.slug}` }, openGraph: { title: p.name, images: p.images.slice(0, 1) } };
}
export default async function Page({ params }: P) {
  const p = await getProduct((await params).slug);
  if (!p) notFound();
  const [more, s, user] = await Promise.all([related(p.id, p.categories.map((c) => c.id)), getSettings(), currentUser()]);
  const avg = p.reviews.length ? p.reviews.reduce((a, r) => a + r.rating, 0) / p.reviews.length : 0;
  const cat = p.categories.find((c) => c.slug !== "uncategorized");
  const Panel = ({ icon: I, title, sub, children, open, i }: { i: number; icon: typeof Info; title: string; sub: string; children: React.ReactNode; open?: boolean }) => (
    <details open={open} className={`${look(i, 3)} ps-flat group`}><summary className="flex list-none items-center gap-4 p-4 sm:p-5"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-(--at)"><I className="size-5" /></span><span className="flex-1"><b className="block text-(--at)">{title}</b><span className="text-xs text-muted">{sub}</span></span><ChevronDown className="size-5 transition group-open:rotate-180" /></summary><div className="px-5 pb-6">{children}</div></details>
  );
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Product", name: p.name, description: plain(p.description).slice(0, 500), image: p.images.map((i) => siteUrl() + i), brand: { "@type": "Brand", name: "PrintSoon" }, ...(p.price && p.mode !== "quote" ? { offers: { "@type": "Offer", price: (p.price / 100).toFixed(2), priceCurrency: "INR", availability: `https://schema.org/${p.inStock ? "InStock" : "OutOfStock"}`, url: `${siteUrl()}/product/${p.slug}` } } : {}), ...(p.reviews.length ? { aggregateRating: { "@type": "AggregateRating", ratingValue: avg.toFixed(1), reviewCount: p.reviews.length } } : {}) }} />
      <div className="wrap py-6">
        <nav aria-label="Breadcrumb" className="mb-5 text-xs text-muted"><Link href="/" className="hover:underline">Home</Link>{cat && <> / <Link href={`/category/${cat.slug}`} className="hover:underline">{cat.name}</Link></>} / <span aria-current="page">{p.name}</span></nav>
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-11">
          <div className="lg:sticky lg:top-36 lg:self-start"><Gallery images={p.images} name={p.name} /></div>
          <div>
            <div className="mb-3 flex items-start justify-between gap-4"><h1 className="ps-text text-2xl font-extrabold leading-8 sm:text-[28px] sm:leading-9">{p.name}</h1><WishButton slug={p.slug} name={p.name} className="shrink-0 ring-1 ring-line" /></div>
            {user?.role === "admin" && <Link href={`/admin/products/${p.id}`} className="mb-3 inline-block text-sm font-bold text-brand-dark underline">Edit this product</Link>}
            {p.reviews.length > 0 && <a href="#reviews" className="mb-3 flex items-center gap-2 text-sm"><Stars value={avg} />{avg.toFixed(1)} ({p.reviews.length} reviews)</a>}
            <div className="rich mb-5 !space-y-2 !text-sm !leading-6" dangerouslySetInnerHTML={{ __html: p.short }} />
            <Configurator whatsapp={s.whatsapp} p={{ id: p.id, name: p.name, mode: p.mode, price: p.price, regular: p.regular, minQty: p.minQty, inStock: p.inStock, sizeOption: p.sizeOption, options: p.options, variations: p.variations }} />
            <ul className="mt-5 grid grid-cols-3 gap-2 text-center text-[11px] font-semibold sm:text-xs">{([[PenLine, "Design confirmed before printing"], [Truck, `Free shipping above ${rupees(s.freeAbove)}`], [UserRoundCheck, "Dedicated support"]] as const).map(([I, t]) => <li key={t} className="rounded-xl bg-mist/70 p-3"><I className="mx-auto mb-2 size-5 text-brand" />{t}</li>)}</ul>
          </div>
        </div>
        <div className="mt-10 space-y-3">
          {p.description && <Panel i={0} open icon={Info} title="Product details" sub="Features, materials and uses"><div className="rich max-w-4xl" dangerouslySetInnerHTML={{ __html: p.description }} /></Panel>}
          <Panel i={1} icon={Truck} title="Delivery and returns" sub="Timelines, shipping charges and cancellations"><div className="rich"><p>Orders are processed within 2–4 business days after confirmation, and delivery typically takes 3–7 business days depending on your location.</p><p>Shipping is free above {rupees(s.freeAbove)} ({rupees(s.homeFreeAbove)} within {s.homeState}); otherwise {rupees(s.shippingFlat)}.</p><p>Customised products cannot be returned unless damaged or defective. <Link href="/delivery-return-policy">Read the full policy</Link>.</p></div></Panel>
          <div id="reviews" className="scroll-mt-40"><Panel i={2} open={p.reviews.length > 0} icon={Star} title={`Reviews (${p.reviews.length})`} sub="Share your experience with this product"><div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]"><ul className="space-y-4">{p.reviews.map((r) => <li key={r.id} className="rounded-xl border border-line p-4 text-sm"><Stars value={r.rating} /><p className="my-2 whitespace-pre-line leading-6">{r.body}</p><p className="text-xs text-muted"><b className="text-navy">{r.name}</b>{r.verified && " · Verified buyer"} · {day(r.createdAt)}</p></li>)}{!p.reviews.length && <li className="text-sm text-muted">No reviews yet. Be the first to share yours.</li>}</ul><ReviewForm productId={p.id} /></div></Panel></div>
        </div>
        {more.length > 0 && <section className="py-12"><Carousel head={<h2 className="ps-text text-2xl font-extrabold">You may also like</h2>}>{more.map((m, i) => <ProductCard key={m.id} p={m} i={i} />)}</Carousel></section>}
      </div>
    </>
  );
}
