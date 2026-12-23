import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Check, ChevronDown, Flame, Gift, MapPin, MessageCircle, Package, PenLine, Sparkles, Truck, Users } from "lucide-react";
import { Carousel } from "@/components/carousel";
import { CopyCode } from "@/components/header";
import { HeroWord } from "@/components/hero-word";
import { Mockup, MOCKUPS, type Kind } from "@/components/mockups";
import { priceNote, ProductCard, Stars } from "@/components/product-card";
import { day, rupees } from "@/lib/format";
import { allProducts, bannerCoupon, bestSellers, getPosts, getSettings, homeReviews, productsBySlugs, type Card } from "@/lib/queries";

const HERO = ["standard-visiting-card", "cotton-t-shirt-men", "custom-mugs", "printed-caps"];
const STRIP = ["sweatshirts-hoodies", "flyers", "standees", "water-bottles", "id-cards", "custom-pens"];
const DEMO: [Kind, string][] = [["tshirt", "#f2a0c0"], ["hoodie", "#b9bdc6"], ["cap", "#ffffff"], ["mug", "#ffffff"], ["card", "#ffffff"], ["bag", "#ffffff"]];
const USES = [["Startup Branding", "startup-branding"], ["Events and Promotions", "events-promotions"], ["Cafe and Restaurant Essentials", "cafe-restaurant-essentials"], ["Employee Engagement", "employee-engagement"], ["Notebooks & Diaries", "notebooks-diaries"], ["Drink Essentials", "drink-essentials"]];
const MOSAIC = ["lg:col-start-1 lg:row-start-1", "lg:col-start-1 lg:row-start-2", "order-first col-span-2 min-h-72 lg:order-none lg:col-span-1 lg:col-start-2 lg:row-span-2 lg:row-start-1", "lg:col-start-3 lg:row-start-1", "lg:col-start-3 lg:row-start-2"];
const kicker = "text-xs font-bold uppercase tracking-[0.18em] text-brand-dark";

function HeroCard({ p, i }: { p: Card; i: number }) {
  return (
    <Link href={`/product/${p.slug}`} style={{ animationDelay: `${i * 0.08}s` }} className={`group relative block aspect-square animate-rise overflow-hidden rounded-[20px] bg-white shadow-card ${i % 2 ? "lg:translate-y-6" : ""}`}>
      {p.images[0] && <Image src={p.images[0]} alt="" fill priority sizes="(max-width:1024px) 46vw, 290px" className="object-cover transition duration-500 group-hover:scale-105" />}
      <span className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-2 rounded-xl bg-white/95 px-3 py-2 shadow-lg">
        <span className="min-w-0"><b className="block truncate text-sm">{p.name}</b><span className="block truncate text-xs text-muted"><b className="text-brand-dark">{p.price ? rupees(p.price) : "Get a quote"}</b> {p.price && priceNote(p)}</span></span>
        <span className="hidden size-8 shrink-0 place-items-center rounded-lg bg-brand text-white sm:grid"><ArrowRight className="size-4" /></span>
      </span>
    </Link>
  );
}

export default async function Home() {
  const [hero, strip, best, revs, posts, s, coupon, all] = await Promise.all([productsBySlugs(HERO), productsBySlugs(STRIP), bestSellers(), homeReviews(), getPosts(), getSettings(), bannerCoupon(), allProducts()]);
  const pic = (slug: string) => all.find((p) => p.slug === slug)?.images[0];
  const tiles: [string, string, string][] = [["T-shirts, Caps & Bags", "tshirts-caps-bags", "cotton-t-shirt-men"], ["Labels & Stickers", "labels-and-stickers-packaging", "product-stickers"], ["Corporate Gifts", "corporate-gifts", "employee-welcome-kit"], ["Mugs & Photo Gifts", "mugs-photo-frames-gifts", "custom-mugs"], ["Banners & Signboards", "banner-signboards", "standees"]];
  const faqs: [string, string][] = [
    ["How long will my order take to reach me?", "Orders are processed within 2–4 business days after confirmation. Delivery then typically takes 3–7 business days, depending on your location."],
    ["Do you charge for shipping?", `Shipping is free on orders above ${rupees(s.freeAbove)}, and above ${rupees(s.homeFreeAbove)} within ${s.homeState}. Otherwise a flat ${rupees(s.shippingFlat)} applies, shown at checkout before you confirm.`],
    ["Can I order just one piece?", "Many products start from a single unit. The product page shows the quantities and price for each one."],
    ["Can I cancel my order?", "Orders can be cancelled only before printing begins. Once the printing process has started, cancellation is not possible."],
    ["What if my order arrives damaged or defective?", "Contact us with photos. Once verified, we ship a replacement at no extra cost or process a refund."],
    ["Can you help with my design?", "Yes. Upload your logo or tell us what you need, and our team will help you prepare the artwork."],
  ];
  return (
    <>
      <section className="hero-bg pb-10 pt-6 lg:pt-10">
        <div className="mx-auto grid max-w-[1208px] items-center gap-8 px-4 lg:grid-cols-[1.02fr_1fr] lg:gap-14">
          <div className="animate-rise">
            <div className="mb-5 flex max-w-[440px] items-center gap-3 rounded-2xl border border-navy/15 bg-mist/80 p-2 pl-3 text-sm font-semibold">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand text-white"><Gift className="size-4" /></span>
              {coupon ? <><span className="flex-1">Extra {coupon.type === "percent" ? `${coupon.value}%` : rupees(coupon.value)} off{coupon.firstOrderOnly && " your first order"}</span><CopyCode code={coupon.code} className="rounded-lg border border-dashed border-brand bg-white px-3 py-2 text-xs" /></> : <span className="flex-1 py-1.5">Free shipping on orders above {rupees(s.freeAbove)}</span>}
            </div>
            <h1 className="text-[40px] font-extrabold leading-[1.08] tracking-tight sm:text-[54px]">Your Logo.<HeroWord words={["Visiting Cards", "T-Shirts", "Mugs", "Banners", "Welcome Kits", "Everything"]} /></h1>
            <p className="mt-4 max-w-lg text-lg leading-7 text-ink">Premium prints for startups, businesses and events. Order from a single piece to thousands, delivered across India.</p>
            <dl className="mt-5 grid max-w-[440px] grid-cols-2 divide-x divide-navy/15 rounded-2xl border border-navy/15 bg-mist/80">
              {([[BadgeCheck, "18+ years", "Printing experience"], [Package, `${Math.floor(all.length / 10) * 10}+`, "Products to customise"]] as const).map(([I, a, b]) => <div key={b} className="flex items-center gap-3 p-3"><span className="grid size-9 place-items-center rounded-lg bg-navy/10 text-brand"><I className="size-5" /></span><div className="flex flex-col-reverse"><dt className="text-xs text-muted">{b}</dt><dd className="text-lg font-extrabold leading-6">{a}</dd></div></div>)}
            </dl>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row"><Link href="/preview" className="btn-brand"><Sparkles className="size-5" />Preview Your Logo</Link><Link href="/shop" className="btn-line">Shop All Products<ArrowRight className="size-4" /></Link></div>
          </div>
          <div className="grid grid-cols-2 gap-2.5">{hero.map((p, i) => <HeroCard key={p.id} p={p} i={i} />)}</div>
        </div>
        <div className="mx-auto max-w-[1208px] px-4">
          <ul className="mt-6 grid grid-cols-2 gap-2 lg:mt-12 lg:grid-cols-4">
            {([[PenLine, "Approve before we print", "Our team confirms your design"], [Truck, "Fast turnaround", "Processed in 2–4 business days"], [Users, "Design support", "Help from idea to artwork"], [MapPin, "Pan-India delivery", "With order tracking"]] as const).map(([I, a, b]) => <li key={a} className="flex items-center gap-3 rounded-xl border border-navy/15 bg-mist/80 p-3"><I className="size-5 shrink-0 text-brand" /><span className="text-[13px] font-semibold leading-4">{a}<span className="hidden pt-0.5 font-normal text-muted sm:block">{b}</span></span></li>)}
          </ul>
          <ul className="noscroll mt-2 flex gap-2 overflow-x-auto lg:grid lg:grid-cols-6">
            {strip.map((p) => <li key={p.id} className="w-56 shrink-0 lg:w-auto"><Link href={`/product/${p.slug}`} className="flex items-center gap-3 rounded-xl border border-navy/15 bg-mist/80 p-2 hover:border-brand">{p.images[0] && <Image src={p.images[0]} alt="" width={42} height={42} className="size-[42px] rounded-lg object-cover" />}<span className="min-w-0 text-xs"><b className="block truncate text-[13px]">{p.name}</b><b className="text-brand-dark">{p.price ? rupees(p.price) : "Quote"}</b> {p.price && priceNote(p)}</span></Link></li>)}
          </ul>
        </div>
      </section>

      <section className="wrap py-12">
        <div className="grid items-center gap-10 rounded-[24px] bg-navy p-6 text-white sm:p-12 lg:grid-cols-[1fr_1.15fr]">
          <div>
            <p className="mb-4 text-3xl font-bold underline decoration-brand decoration-4 underline-offset-8">Preview</p>
            <h2 className="text-3xl font-extrabold leading-tight sm:text-[40px]">See your logo on our products in <span className="text-brand">seconds</span></h2>
            <ol className="my-7 grid grid-cols-3 gap-2.5">{[["Upload logo", "PNG, JPG, WEBP or SVG, or type your brand name."], ["Adjust it", "Pick the colour, size and position."], ["Order", "Your logo goes with you to the product page."]].map(([t, d], i) => <li key={t} className="rounded-xl border border-white/15 bg-white/[0.07] p-3.5"><span className="mb-2.5 grid size-7 place-items-center rounded-full bg-brand-dark text-xs font-bold">{i + 1}</span><b className="block text-[13px]">{t}</b><span className="mt-1 hidden text-xs leading-[18px] text-white/75 sm:block">{d}</span></li>)}</ol>
            <Link href="/preview" className="btn-brand w-full sm:w-auto">Generate My Free Preview<ArrowRight className="size-4" /></Link>
            <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-white/85">{["Free to use", "No design skills needed", "Works on mobile"].map((t) => <li key={t} className="flex items-center gap-1.5"><Check className="size-4 text-green-400" />{t}</li>)}</ul>
          </div>
          <div className="rounded-[20px] bg-white p-4 text-navy shadow-2xl">
            <div className="mb-3 flex items-center justify-between text-xs font-bold"><span aria-hidden className="flex gap-1.5">{[1, 2, 3].map((i) => <i key={i} className="size-2.5 rounded-full bg-line" />)}</span>PrintSoon Preview</div>
            <div className="relative grid grid-cols-3 gap-2.5">
              {DEMO.map(([k, c]) => <div key={k} className="overflow-hidden rounded-xl border border-line text-center text-[11px] font-bold sm:text-xs"><Mockup kind={k} color={c} logo="/brand/logo.png" animate /><span className="block py-2">{MOCKUPS[k].label}</span></div>)}
              <span aria-hidden className="scan absolute inset-y-0 w-[3px] rounded bg-brand" />
            </div>
            <Link href="/preview" className="mt-4 block text-center text-[13px] font-bold text-brand-dark hover:underline">Try it with your logo →</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1320px] px-4 py-8">
        <Carousel head={<div className="flex items-center justify-between"><h2 className="flex items-center gap-2 text-2xl font-extrabold sm:text-[30px]"><Flame className="size-8 fill-star text-brand" />Best Sellers</h2><Link href="/shop" className="border-b-2 border-brand pb-1 text-sm font-bold">View all</Link></div>}>{best.map((p) => <ProductCard key={p.id} p={p} />)}</Carousel>
      </section>

      <section className="wrap py-8" aria-labelledby="cats">
        <h2 id="cats" className="sr-only">Shop by category</h2>
        <div className="grid grid-cols-2 gap-3 sm:gap-7 lg:grid-cols-[1fr_2.1fr_1fr] lg:grid-rows-2">
          {tiles.map(([t, slug, img], i) => <Link key={slug} href={`/${slug}`} className={`group relative min-h-44 overflow-hidden rounded-2xl border border-line bg-mist lg:min-h-[290px] ${MOSAIC[i]}`}>{pic(img) && <Image src={pic(img)!} alt="" fill sizes="(max-width:1024px) 100vw, 600px" className="object-cover transition duration-500 group-hover:scale-105" />}<span className="absolute inset-0 bg-gradient-to-t from-navy/90 via-navy/10 to-transparent" /><span className="absolute inset-x-0 bottom-0 p-4 text-center text-white"><b className={`block font-extrabold leading-tight ${i === 2 ? "text-2xl sm:text-3xl" : "text-base sm:text-lg"}`}>{t}</b><span className={i === 2 ? "btn-brand mt-4" : "text-xs text-white/90"}>{i === 2 ? "Shop now" : "With your logo"}</span></span></Link>)}
        </div>
      </section>

      {revs.length > 0 && (
        <section className="wrap py-10">
          <Carousel item="w-[78%] sm:w-[300px]" head={<><h2 className="text-2xl font-bold sm:text-[28px]">What Our Customers Say</h2><p className="mt-1 text-sm text-muted">Reviews from people who ordered with PrintSoon.</p></>}>
            {revs.map((r) => <figure key={r.id} className="flex h-full flex-col rounded-2xl border border-line p-4"><Stars value={r.rating} /><blockquote className="my-3 line-clamp-5 flex-1 text-sm leading-6 text-ink">{r.body}</blockquote><figcaption className="text-[13px] font-semibold">{r.name}{r.verified && <span className="ml-2 rounded bg-green-100 px-2 py-0.5 text-[11px] text-green-800">✓ Verified</span>}<Link href={`/product/${r.slug}`} className="mt-2 block truncate border-t border-line pt-2 text-xs text-muted hover:text-brand-dark">{r.product}</Link></figcaption></figure>)}
          </Carousel>
        </section>
      )}

      <section className="wrap py-12">
        <h2 className="max-w-xl text-3xl font-extrabold leading-tight sm:text-[36px]">One print partner for your whole business</h2>
        <p className="mt-4 max-w-3xl leading-7 text-ink">PrintSoon helps businesses, startups and individuals turn ideas into impactful print, from the first visiting card to complete employee welcome kits.</p>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[["High-quality printing", "Advanced printing technology and premium materials give sharp colours, clean finishes and long-lasting prints."], ["Fast turnaround", "Quick processing and on-time delivery without compromising on quality."], ["Affordable pricing", "Competitive, transparent prices. You see the cost of every option before you order."], ["Made your way", "Choose sizes, finishes, materials and quantities to match your brand."], ["Professional design support", "Our creative team helps you turn an idea into print-ready artwork."], ["Customer-first approach", "Dedicated support and clear communication from order to delivery."]].map(([t, d], i) => <li key={t} className="rounded-2xl border border-line p-6"><span className="mb-5 grid size-7 place-items-center rounded-lg bg-peach text-xs font-bold text-brand-dark">{i + 1}</span><h3 className="mb-2 font-bold">{t}</h3><p className="text-sm leading-6 text-ink">{d}</p></li>)}
        </ol>
      </section>

      {posts.length > 0 && (
        <section className="mx-auto max-w-[1304px] px-4 py-8">
          <Carousel accent="bg-brand" item="w-[84%] sm:w-[405px]" head={<><h2 className="text-[30px] font-semibold">Inside PrintSoon</h2><p className="mt-1 max-w-xl text-sm leading-6 text-muted">Branding ideas and product insights from our team.</p></>} foot={<Link href="/blog" className="btn-line rounded-full">Read all articles<ArrowRight className="size-4" /></Link>}>
            {posts.slice(0, 6).map((p) => <Link key={p.id} href={`/blog/${p.slug}`} className="group block h-full overflow-hidden rounded-[20px] border border-line shadow-sm"><span className="relative block aspect-[16/10] bg-mist">{p.image && <Image src={p.image} alt="" fill sizes="405px" className="object-cover" />}</span><span className="block p-5"><b className="line-clamp-2 min-h-12 font-semibold leading-6 group-hover:text-brand-dark">{p.title}</b><span className="mt-3 flex justify-between border-t border-line pt-4 text-xs"><b className="border-b-2 border-brand pb-1">Read story →</b><span className="text-muted">{day(p.date)}</span></span></span></Link>)}
          </Carousel>
        </section>
      )}

      <section className="mx-auto grid max-w-[1304px] items-center gap-12 px-4 py-14 lg:grid-cols-2">
        <div className="relative aspect-[16/10] overflow-hidden rounded-[22px] bg-mist shadow-xl">{pic("employee-welcome-kit") && <Image src={pic("employee-welcome-kit")!} alt="Employee welcome kit printed by PrintSoon" fill sizes="(max-width:1024px) 100vw, 620px" className="object-cover" />}<span className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold"><MapPin className="size-3.5" />Bangalore</span></div>
        <div>
          <p className={kicker}>Why PrintSoon</p>
          <h2 className="mt-2 text-3xl font-semibold leading-tight">Printing made easy, from idea to doorstep</h2>
          <p className="mt-4 leading-7 text-ink">Order online, talk to our team or send your idea on WhatsApp. If something isn’t right with your print, we offer a replacement or refund under our policy.</p>
          <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-line pt-5">{[["18+", "Years of experience"], ["From 1", "Piece on many products"], ["Pan-India", "Delivery"]].map(([a, b]) => <div key={b} className="flex flex-col-reverse justify-end"><dt className="text-xs text-muted">{b}</dt><dd className="text-lg font-bold sm:text-xl">{a}</dd></div>)}</dl>
          <div className="mt-6 flex flex-wrap gap-3"><Link href="/shop" className="btn-brand rounded-full">Explore products<ArrowRight className="size-4" /></Link><Link href="/about-us" className="btn-line rounded-full">About PrintSoon</Link></div>
        </div>
      </section>

      <section className="border-y border-line bg-mist/60 py-9">
        <div className="mx-auto grid max-w-[1304px] items-center gap-6 px-4 lg:grid-cols-[260px_1fr]">
          <div><p className={kicker}>Shop by need</p><h2 className="mt-1 text-[26px] font-semibold leading-8">Made for your business</h2></div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">{USES.map(([t, slug]) => <li key={slug}><Link href={`/${slug}`} className="grid h-full min-h-20 place-items-center rounded-xl border border-line bg-white p-3 text-center text-[13px] font-bold hover:border-brand hover:text-brand-dark">{t}</Link></li>)}</ul>
        </div>
      </section>

      <section className="py-14" aria-labelledby="faq">
        <div className="wrap">
          <p className={kicker}>● FAQ</p>
          <div className="mb-6 mt-2 flex flex-wrap items-end justify-between gap-4"><div><h2 id="faq" className="text-[30px] font-bold leading-9">Everything You Need to Know</h2><p className="mt-2 max-w-xl leading-7 text-muted">Quick answers about ordering, design, shipping and delivery.</p></div><div className="flex gap-2"><Link href="/shop" className="btn-brand">Shop Now</Link><Link href="/faqs" className="btn-line">View all FAQs</Link></div></div>
          <div className="grid items-start gap-3 lg:grid-cols-2">{faqs.map(([q, a]) => <details key={q} className="group rounded-xl border border-line bg-white"><summary className="flex list-none items-center justify-between gap-4 p-4 text-sm font-semibold">{q}<span className="grid size-7 shrink-0 place-items-center rounded-full border border-line"><ChevronDown className="size-4 transition group-open:rotate-180" /></span></summary><p className="px-4 pb-4 text-sm leading-6 text-ink">{a}</p></details>)}</div>
          <p className="mt-8 flex items-center justify-center gap-2 text-sm"><MessageCircle className="size-4 text-brand" />Still have a question? <Link href="/contact" className="font-bold text-brand-dark underline">Talk to us</Link></p>
        </div>
      </section>
    </>
  );
}
