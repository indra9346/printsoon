import { Fragment } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown, MessageCircle } from "lucide-react";
import { Carousel } from "@/components/carousel";
import { Mockup, MOCKUPS, type Kind } from "@/components/mockups";
import { ProductCard, Stars } from "@/components/product-card";
import { Slider } from "@/components/slider";
import { PmHome } from "@/components/pm-home";
import type { SectionKey, Tile } from "@/lib/home-data";
import { day, rupees } from "@/lib/format";
import { look } from "@/lib/look";
import { bestSellers, fill, getHome, getPosts, getSettings, homeReviews } from "@/lib/queries";

const DEMO: [Kind, string][] = [["tshirt", "#f2a0c0"], ["hoodie", "#b9bdc6"], ["cap", "#ffffff"], ["mug", "#ffffff"], ["card", "#ffffff"], ["bag", "#ffffff"]];
const wide = "mx-auto max-w-[1408px] px-3 py-[18px] sm:px-4";

const Title = ({ children }: { children: string }) => <h2 data-rev className="ps-title mb-6"><span className="ps-text">{children}</span></h2>;

function Tiles({ items, group, big }: { items: Tile[]; group: number; big?: boolean }) {
  return (
    <ul className={`grid grid-cols-2 gap-2.5 sm:gap-5 ${big ? "md:grid-cols-3" : "lg:grid-cols-4"}`}>
      {items.map(({ title, image, href }, i) => (
        <li key={title + i}><Link href={href} className={`${look(i, group)} block h-full p-1.5 pb-3 sm:p-0 sm:pb-3`}>
          <span className={`block overflow-hidden rounded-xl sm:rounded-none ${big ? "aspect-[4/3] sm:aspect-[432/386]" : "aspect-[4/3] sm:aspect-[318/200]"}`}>
            {/* Small, already compressed pictures; the moving ones must be served as they are. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt="" loading="lazy" decoding="async" className="ps-zoom size-full object-cover" />
          </span>
          <span className="ps-name ps-under block px-2 pt-2.5 text-center text-[13px] font-bold leading-tight sm:pt-4 sm:text-lg">{title}</span>
        </Link></li>
      ))}
    </ul>
  );
}

export default async function Home() {
  if ((await getSettings()).format === "printmine") return <PmHome />;
  const [best, revs, posts, s, h] = await Promise.all([bestSellers(), homeReviews(), getPosts(), getSettings(), getHome()]);
  const at = (k: SectionKey) => h.titles[k];
  const parts: Record<SectionKey, React.ReactNode> = {
    banners: h.banners.length > 0 && (
      <section aria-label="Offers" className={`${wide} pt-3.5`}>
        <div className="ps-banner">
          <Slider label="Offers" delay={5000} arrows className="[--gap:0px] [--per:1]">
            {h.banners.map(({ image, phone, href, alt }, i) => (
              <Link key={i} href={href} className="block">
                <picture>
                  <source media="(max-width: 767px)" srcSet={phone || image} width={750} height={800} />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={image} alt={alt} width={1600} height={400} fetchPriority={i ? "auto" : "high"} className="block h-auto w-full" />
                </picture>
              </Link>
            ))}
          </Slider>
        </div>
      </section>
    ),
    circles: h.circles.length > 0 && (
      <section className={wide}>
        <Title>{at("circles")}</Title>
        <Slider label="Categories" delay={1000} className="[--gap:12px] [--per:3] sm:[--gap:30px] sm:[--per:4] lg:[--per:7.5]">
          {h.circles.map(({ title: t, image, href }, i) => (
            <Link key={t + i} href={href} className={`ps-circle ps-p${(i % 6) + 1} mx-auto block max-w-[104px] sm:max-w-none`}>
              <span className="ps-ring mx-auto w-[78px] sm:w-auto"><span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image} fetchPriority="low" alt="" width={250} height={250} className="block h-auto w-full rounded-full" />
              </span></span>
              <span className="mt-1 flex min-h-11 items-center justify-center gap-1.5 rounded-[5px] bg-white px-1 text-center text-[11.5px] font-bold leading-tight sm:min-h-[60px] sm:text-sm lg:justify-between lg:px-3.5"><span className="lg:flex-1">{t}</span><i className="ps-go hidden size-10 shrink-0 place-items-center rounded-full bg-[#f3f3f5] lg:grid"><ArrowRight className="size-4" /></i></span>
            </Link>
          ))}
        </Slider>
      </section>
    ),
    needs: h.needs.length > 0 && (
      <section className={wide}><Title>{at("needs")}</Title><Tiles items={h.needs} group={0} /></section>
    ),
    popular: h.popular.length > 0 && (
      <section className={wide}><Title>{at("popular")}</Title><Tiles items={h.popular} group={4} /></section>
    ),
    launches: h.launches.length > 0 && (
      <section className={wide}>
        <Title>{at("launches")}</Title>
        <Slider label="New launches" delay={2000} arrows dots className="[--gap:12px] [--per:1.15] sm:[--gap:20px] sm:[--per:2] lg:[--per:3]">
          {h.launches.map(({ title: t, image, href }, i) => <Link key={t + i} href={href} className="block overflow-hidden rounded-2xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} fetchPriority="low" alt={t} width={474} height={208} className="block h-auto w-full" />
          </Link>)}
        </Slider>
      </section>
    ),
    best: h.best.length > 0 && (
      <section className={wide}><Title>{at("best")}</Title><Tiles items={h.best} group={2} big /></section>
    ),
    clients: h.clients.length > 0 && (
      <section className={wide}>
        <Title>{at("clients")}</Title>
        <Slider label="Our customers" delay={2200} speed={1000} className="[--gap:8px] [--per:3] sm:[--gap:15px] sm:[--per:4]">
          {h.clients.map(({ name: c, image }, i) => <div key={c + i} className="p-0.5 pb-5"><div className={`${look(i, 4)} grid h-[76px] place-items-center p-1.5 sm:h-[170px] sm:p-3`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} fetchPriority="low" alt={c} width={300} height={150} className="ps-logo max-h-full w-auto max-w-full rounded-lg object-contain" />
          </div></div>)}
        </Slider>
      </section>
    ),
    why: h.why.length > 0 && (
      <section className={wide}>
        <Title>{at("why")}</Title>
        <ul className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {h.why.map(({ title: t, text: d, image }, i) => <li key={t + i} className={`${look(i, 2)} flex gap-5 p-[18px] sm:p-6`}>
            <span className="ps-icon size-20 shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image} alt="" width={60} height={60} loading="lazy" className="size-[52px] object-contain" />
            </span>
            <span><h3 className="mb-1.5 text-lg font-bold leading-6 text-(--at)">{t}</h3><p className="text-[15px] leading-6 text-ink">{d}</p></span>
          </li>)}
        </ul>
      </section>
    ),
    strip: (
      <section className={wide}>
        {h.strip.map((x) => <Link key={x.image} href={x.href} data-rev className="ps-tilt block overflow-hidden rounded-[24px] shadow-card">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={x.image} alt={x.title} width={1600} height={400} loading="lazy" className="block h-28 w-full object-cover object-right sm:h-auto" />
        </Link>)}
      </section>
    ),
    points: (
      <section className={wide}>
        <Title>{at("points")}</Title>
        <div className="grid items-center gap-8 lg:grid-cols-2">
          <div data-rev className="ps-soft p-5 sm:p-8">
            <ul className="space-y-3 text-[15px] font-medium leading-6 text-navy">{h.points.map(({ text: p }) => <li key={p} className="flex gap-3"><Check className="mt-0.5 size-5 shrink-0 text-brand" strokeWidth={3} />{p}</li>)}</ul>
            <p className="mt-5 leading-7 text-ink">We make printing simple, personalized, and high-quality without stretching your budget. From marketing collaterals and branded merchandise to corporate gifting kits, PrintSoon delivers consistent quality and seamless service.</p>
          </div>
          <div data-rev><Image src="/home/why-printsoon.webp" alt="T-shirt, cap, ID card, paper bag and cup printed with your artwork" width={400} height={400} sizes="400px" className="mx-auto h-auto w-full max-w-[560px]" /></div>
        </div>
      </section>
    ),
    products: (
      <section className={wide}>
        <Title>{at("products")}</Title>
        <Carousel head={<div className="flex items-center justify-between gap-4"><p className="text-[15px] text-ink">Our most ordered products, with prices.</p><Link href="/shop" className="shrink-0 border-b-2 border-brand pb-1 text-sm font-bold">View all</Link></div>}>{best.map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}</Carousel>
      </section>
    ),
    preview: (
      <section className={wide}>
        <div data-rev className="ps-band grid items-center gap-8 rounded-[28px] p-5 sm:p-10 lg:grid-cols-[1fr_1.1fr]">
          <div className="relative">
            <h2 className="text-3xl font-extrabold leading-tight sm:text-[38px]">See your logo on our products in seconds</h2>
            <ol className="my-6 grid grid-cols-3 gap-2.5">{[["Upload logo", "PNG, JPG, WEBP or SVG, or type your brand name."], ["Adjust it", "Pick the colour, size and position."], ["Order", "Your logo goes with you to the product page."]].map(([t, d], i) => <li key={t} className="rounded-2xl bg-white/20 p-3.5"><span className="mb-2.5 grid size-7 place-items-center rounded-full bg-white text-xs font-bold text-brand-dark">{i + 1}</span><b className="block text-[13px]">{t}</b><span className="mt-1 hidden text-xs leading-[18px] sm:block">{d}</span></li>)}</ol>
            <Link href="/preview" className="btn-line w-full sm:w-auto">Generate My Free Preview<ArrowRight className="size-4" /></Link>
          </div>
          <div className="relative rounded-[20px] bg-white p-4 text-navy">
            <div className="relative grid grid-cols-3 gap-2.5">
              {DEMO.map(([k, c]) => <div key={k} className="overflow-hidden rounded-xl border border-line text-center text-[11px] font-bold sm:text-xs"><Mockup kind={k} color={c} logo="/brand/logo.png" animate /><span className="block py-2">{MOCKUPS[k].label}</span></div>)}
              <span aria-hidden className="scan absolute inset-y-0 w-[3px] rounded bg-brand" />
            </div>
          </div>
        </div>
      </section>
    ),
    reviews: (
      revs.length > 0 && (
        <section className={wide}>
          <Title>{at("reviews")}</Title>
          <Carousel item="w-[78%] sm:w-[300px]" head={<p className="text-[15px] text-ink">Reviews from people who ordered with PrintSoon.</p>}>
            {revs.map((r, i) => <figure key={r.id} className={`${look(i, 1)} flex h-full flex-col p-5`}><Stars value={r.rating} /><blockquote className="my-3 line-clamp-5 flex-1 text-sm leading-6 text-ink">{r.body}</blockquote><figcaption className="text-[13px] font-semibold">{r.name}{r.verified && <span className="ml-2 rounded bg-green-100 px-2 py-0.5 text-[11px] text-green-800">✓ Verified</span>}<Link href={`/product/${r.slug}`} className="mt-2 block truncate border-t border-line pt-2 text-xs text-muted hover:text-brand-dark">{r.product}</Link></figcaption></figure>)}
          </Carousel>
        </section>
      )
    ),
    blog: (
      posts.length > 0 && (
        <section className={wide}>
          <Title>{at("blog")}</Title>
          <Carousel item="w-[84%] sm:w-[405px]" head={<p className="text-[15px] text-ink">Branding ideas and product insights from our team.</p>} foot={<Link href="/blog" className="btn-line">Read all articles<ArrowRight className="size-4" /></Link>}>
            {posts.slice(0, 6).map((p, i) => <Link key={p.id} href={`/blog/${p.slug}`} className={`${look(i, 2)} block h-full`}><span className="relative block aspect-[16/10] overflow-hidden">{p.image && <Image src={p.image} alt="" fill sizes="405px" className="ps-zoom object-cover" />}</span><span className="block p-5"><b className="ps-name line-clamp-2 min-h-12 leading-6">{p.title}</b><span className="mt-3 flex justify-between text-xs"><b>Read story →</b><span className="text-muted">{day(p.date)}</span></span></span></Link>)}
          </Carousel>
        </section>
      )
    ),
    faqs: h.faqs.length > 0 && (
      <section className={wide}>
        <Title>{at("faqs")}</Title>
        <div className="grid items-start gap-3 lg:grid-cols-2">{h.faqs.map(({ q, a }, i) => <details key={q + i} className={`${look(i, 3)} ps-flat group`}><summary className="flex list-none items-center justify-between gap-4 p-4 text-[15px] font-semibold">{q}<ChevronDown className="size-5 shrink-0 text-(--at) transition group-open:rotate-180" /></summary><p className="px-4 pb-4 text-sm leading-6 text-ink">{fill(a, s)}</p></details>)}</div>
      </section>
    ),
    closing: (
      <section className={`${wide} pb-14 pt-8`}>
        <div data-rev className="mx-auto max-w-3xl text-center">
          <h2 className="ps-text text-[28px] font-extrabold leading-tight">{h.closing[0]?.title}</h2>
          <p className="mt-3 leading-7 text-ink">{h.closing[0]?.text}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-4"><Link href="/shop" className="btn-brand">Shop All Products<ArrowRight className="size-4" /></Link><Link href="/contact" className="btn-line"><MessageCircle className="size-4" />Talk to us</Link></div>
        </div>
      </section>
    ),
  };
  return (
    <>
      <h1 className="sr-only">PrintSoon: custom printing and corporate gifts with your logo</h1>
      {h.order.filter((k) => !h.hidden.includes(k)).map((k) => <Fragment key={k}>{parts[k]}</Fragment>)}
    </>
  );
}
