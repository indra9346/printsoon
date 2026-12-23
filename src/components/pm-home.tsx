import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Check, ChevronDown, Gift, MapPin, Package, Palette, PenLine, Sparkles, Star, Truck } from "lucide-react";
import { Carousel } from "@/components/carousel";
import { CopyCode } from "@/components/header";
import { PmDemo, PmWord } from "@/components/pm-parts";
import { priceNote, ProductCard, Stars } from "@/components/product-card";
import { CLIENTS } from "@/lib/clients";
import { day, rupees } from "@/lib/format";
import { allProducts, bannerCoupon, bestSellers, getMenu, getPosts, getSettings, homeReviews, productsBySlugs, type Card } from "@/lib/queries";

/** The front page in the printmine.in format, filled with PrintSoon's own products, prices, photos and facts. */
const HERO = ["standard-visiting-card", "cotton-t-shirt-men", "printed-caps", "sweatshirts-hoodies", "custom-mugs", "custom-pens"];
const TILES: [title: string, sub: string, href: string, slug: string][] = [
  ["Printed T-Shirts", "With your company logo", "/tshirts-caps-bags", "cotton-t-shirt-men"],
  ["Mugs & Gifts", "With your photo or logo", "/mugs-photo-frames-gifts", "custom-mugs"],
  ["Corporate Gifts", "With your company logo", "/corporate-gifts", "employee-welcome-kit"],
  ["Labels & Stickers", "With your brand name", "/labels-and-stickers-packaging", "product-stickers"],
  ["Visiting Cards", "With your company name", "/visiting-cards", "standard-visiting-card"],
];
const tone = (i: number) => `ps-p${(i % 6) + 1} ps-pat${((i + 2) % 6) + 1}`;
const note = (p: Card) => (p.price && p.mode !== "quote" ? <><b className="pm-price">{rupees(p.price)}</b> {priceNote(p)}</> : <b className="pm-price">Get a quote</b>);

export async function PmHome() {
  const [hero, best, revs, posts, s, coupon, all, menu] = await Promise.all([productsBySlugs(HERO), bestSellers(), homeReviews(), getPosts(), getSettings(), bannerCoupon(), allProducts(), getMenu()]);
  const pic = (slug: string) => all.find((p) => p.slug === slug)?.images[0];
  const avg = revs.length ? revs.reduce((a, r) => a + r.rating, 0) / revs.length : 0;
  const facts = [
    ["Order from a single piece", "Many products start from one unit, perfect for trials, pilot campaigns and custom requirements. The product page shows the price for every quantity."],
    ["Fast turnaround", "Orders are processed within 2–4 business days after confirmation. Delivery then typically takes 3–7 business days, depending on your location."],
    ["Design support included", "Upload your logo or tell us what you need. Our creative team helps you turn an idea into print-ready artwork."],
    ["High-quality printing", "Advanced printing technology and premium materials give sharp colours, clean finishes and long-lasting prints."],
    ["Clear, fair prices", "Competitive, transparent prices. You see the cost of every size, finish and quantity before you order."],
    ["Free shipping on bigger orders", `Shipping is free above ${rupees(s.freeAbove)}, and above ${rupees(s.homeFreeAbove)} within ${s.homeState}. Otherwise a flat ${rupees(s.shippingFlat)} applies, shown at checkout before you confirm.`],
  ];
  const faqs = [
    ["How long will my order take to reach me?", facts[1][1]],
    ["Can I order just one piece?", facts[0][1]],
    ["Can you help with my design?", "Yes. Upload your logo or tell us what you need, and our team will help you prepare the artwork."],
    ["Do you charge for shipping?", facts[5][1]],
    ["Can I cancel or change my order after placing it?", "Orders can be cancelled only before printing begins. Once the printing process has started, cancellation is not possible."],
    ["What if I receive a damaged or defective order?", "Contact us with photos. Once verified, we ship a replacement at no extra cost or process a refund."],
  ];
  return (
    <>
      <section className="pm-hero" aria-labelledby="pm-h">
        <div className="pm-hero-wrap">
          <div className="pm-copy">
            <div className="pm-offer">
              <span className="pm-gift"><Gift /></span>
              {coupon ? <><span className="pm-offer-t">Extra {coupon.type === "percent" ? `${coupon.value}%` : rupees(coupon.value)} off{coupon.firstOrderOnly && " on first order"}</span><CopyCode code={coupon.code} className="pm-code" /></> : <span className="pm-offer-t">Free shipping on orders above {rupees(s.freeAbove)}</span>}
            </div>
            <h1 id="pm-h">Your Logo.<PmWord words={["Visiting Cards", "T-Shirts", "Hoodies", "Mugs", "Welcome Kits", "Everything"]} /></h1>
            <p className="pm-sub">Premium prints for startups, businesses and events. Order from a single piece, delivered across India.</p>
            <dl className="pm-proof">
              {revs.length > 0
                ? <div><span><Star className="fill-star text-star" /></span><div><dd>{avg.toFixed(1)} <Stars value={avg} /></dd><dt>Customer reviews</dt></div></div>
                : <div><span><BadgeCheck className="text-star" /></span><div><dd>18+ years</dd><dt>Printing experience</dt></div></div>}
              <div><span><Package /></span><div><dd>{Math.floor(all.length / 10) * 10}+</dd><dt>Products to print</dt></div></div>
            </dl>
            <div className="pm-ctas">
              <Link href="/preview" className="pm-main"><span className="pm-play"><Sparkles /></span><span><b>Preview Your Logo</b><small>Ready in seconds</small></span></Link>
              <Link href="#best-sellers" className="pm-second">Shop Best Sellers<ArrowRight /></Link>
            </div>
          </div>
          <div className="pm-art">
            {hero.slice(0, 4).map((p) => (
              <Link key={p.id} href={`/product/${p.slug}`} className="pm-tile">
                {p.images[0] && <Image src={p.images[0]} alt="" fill priority sizes="(max-width:989px) 46vw, 280px" />}
                <span className="pm-tag"><span><b>{p.name}</b><small>{note(p)}</small></span><em><ArrowRight /></em></span>
              </Link>
            ))}
          </div>
          <ul className="pm-chips noscroll">
            {hero.map((p, i) => <li key={p.id} className={i < 4 ? "in-art" : ""}><Link href={`/product/${p.slug}`} className="pm-chip">{p.images[0] && <Image src={p.images[0]} alt="" width={42} height={42} />}<span><b>{p.name}</b><small>{note(p)}</small></span></Link></li>)}
            <li className="pm-all-chip"><Link href="/shop" className="pm-chip">View all →</Link></li>
          </ul>
          <ul className="pm-trust">
            {([[PenLine, "Approve Before We Print", "Upload your logo, preview it live"], [Truck, "Fast Turnaround", "Processed in 2–4 business days"], [Palette, "Design Support", "Help from idea to artwork"], [MapPin, "Pan-India Delivery", "Safe, tracked shipping"]] as const).map(([I, a, b]) => <li key={a}><I /><span><b>{a}</b><small>{b}</small></span></li>)}
          </ul>
        </div>
      </section>

      <section className="pm-promo" aria-labelledby="pm-p">
        <div className="pm-promo-card">
          <div className="pm-promo-left">
            <div className="pm-promo-copy"><p className="pm-pword">Preview</p><h2 id="pm-p">See your logo on our products in <span>seconds</span></h2></div>
            <ol className="pm-steps">{[["Upload logo", "PNG, JPG, WEBP or SVG, or just type your brand name."], ["Adjust it", "Pick the colour, size and position you like."], ["Preview & order", "Your logo goes with you to the product page."]].map(([t, d], i) => <li key={t}><i>{i + 1}</i><b>{t}</b><small>{d}</small></li>)}</ol>
            <div className="pm-promo-cta">
              <Link href="/preview" className="pm-main">Generate My Free Preview<ArrowRight /></Link>
              <ul>{["100% free", "No design skills needed", "Works on mobile"].map((t) => <li key={t}><Check />{t}</li>)}</ul>
            </div>
          </div>
          <PmDemo />
        </div>
      </section>

      <section id="best-sellers" className="pm-best">
        <Carousel item="w-[calc((100%-12px)/2.15)] sm:w-[calc((100%-32px)/3)] lg:w-[calc((100%-54px)/4)]" head={<div className="flex items-end justify-between"><h2>🔥 <span className="ps-text">Best Sellers</span></h2><Link href="/shop" className="pm-viewall">View all</Link></div>}>{best.map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}</Carousel>
      </section>

      <section className="pm-mosaic" aria-label="Shop by category">
        {TILES.map(([t, sub, href, slug], i) => (
          <Link key={href} href={href} className={`t${i + 1}`}>
            {pic(slug) && <Image src={pic(slug)!} alt="" fill sizes={i === 2 ? "(max-width:989px) 94vw, 570px" : "(max-width:989px) 46vw, 270px"} />}
            <span><b>{t}</b><small>{sub}</small>{i === 2 && <em>Shop now</em>}</span>
          </Link>
        ))}
      </section>

      {revs.length > 0 && (
        <section id="reviews" className="pm-reviews">
          <Carousel item="w-[230px]" head={<><h2 className="ps-text">What Our Customers Say</h2><p>Experiences shared by people using customised products from PrintSoon.</p></>}>
            {revs.map((r, i) => <figure key={r.id} className={`ps-card ps-flat ${tone(i)}`}><span className="pm-rev-ph">{r.images[0] && <Image src={r.images[0]} alt="" fill sizes="230px" />}</span><div><Stars value={r.rating} /><blockquote>{r.body}</blockquote><figcaption><b>{r.name}</b>{r.verified && <span><Check strokeWidth={3} />Verified</span>}</figcaption></div><Link href={`/product/${r.slug}`}>{r.product}</Link></figure>)}
          </Carousel>
        </section>
      )}

      <section className="pm-facts">
        <h2 className="ps-text">One print partner for your whole business</h2>
        <p>PrintSoon helps businesses, startups and individuals turn ideas into impactful print, from the first visiting card to complete employee welcome kits. With over 18 years of experience, we take an order for one piece as seriously as an order for thousands.</p>
        <ol>{facts.map(([t, d], i) => <li key={t} className={`ps-card ps-flat ${tone(i)}`}><i>{i + 1}</i><h3>{t}</h3><p>{d}</p></li>)}</ol>
        <p><strong>What we print:</strong> {menu.map((m, i) => <span key={m.id}>{i > 0 && (i === menu.length - 1 ? " and " : ", ")}<Link href={`/${m.slug}`}>{m.label}</Link></span>)}. We serve startups, small businesses, schools, cafes, event teams and large companies across India.</p>
      </section>

      {posts.length > 0 && (
        <section className="pm-blog">
          <Carousel item="w-[82%] sm:w-[calc((100%-26px)/2)] lg:w-[calc((100%-52px)/3)]" head={<><h2 className="ps-text">Inside PrintSoon</h2><p>Branding ideas, product insights and news from our team.</p></>} foot={<Link href="/blog" className="pm-pill">Read all articles<ArrowRight /></Link>}>
            {posts.slice(0, 9).map((p, i) => <Link key={p.id} href={`/blog/${p.slug}`} className={`pm-post ps-card ps-flat ${tone(i)}`}><span className="pm-post-ph">{p.image && <Image src={p.image} alt="" fill sizes="(max-width:640px) 82vw, 420px" />}</span><span className="pm-post-b"><b>{p.title}</b><span><em>Read story<ArrowRight /></em><small>{day(p.date)}</small></span></span></Link>)}
          </Carousel>
        </section>
      )}

      <section className="pm-team">
        <div className="pm-team-ph"><Image src="/home/why-printsoon.webp" alt="T-shirt, cap, ID card, paper bag and cup printed with your artwork" fill sizes="(max-width:1024px) 94vw, 620px" /><span><MapPin />Bangalore, Karnataka</span></div>
        <div>
          <p className="pm-eye">Why PrintSoon</p>
          <h2 className="ps-text">Printing made easy, from idea to doorstep</h2>
          <p className="pm-lead">Order online, talk to our team or send your idea on WhatsApp. If something isn’t right with your print, we offer a replacement or refund under our policy.</p>
          <dl>{[["18+ years", "Printing experience"], ["From 1", "Piece on many products"], ["Pan-India", "Tracked delivery"]].map(([a, b]) => <div key={b}><dd>{a}</dd><dt>{b}</dt></div>)}</dl>
          <div className="pm-pills"><Link href="/shop" className="pm-pill is-main">Explore products<ArrowRight /></Link><Link href="/about-us" className="pm-pill">About PrintSoon</Link></div>
        </div>
      </section>

      <section className="pm-clients">
        <div><div><p className="pm-eye">Our clients</p><h2 className="ps-text">Our Happy Customers</h2></div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <ul className="noscroll" tabIndex={0} aria-label="Customer logos">{CLIENTS.map((c, i) => <li key={c} className={`ps-card ps-flat ${tone(i)}`}><img src={`/home/logo-${i + 1}.webp`} alt={c} width={300} height={150} loading="lazy" /></li>)}</ul></div>
      </section>

      <section className="pm-faq" aria-labelledby="pm-f">
        <div>
          <header><div><p className="pm-eye"><i />FAQ</p><h2 id="pm-f" className="ps-text">Everything You Need to Know</h2><p>Find quick answers about ordering, customisation, design, pricing, shipping and delivery.</p></div><nav aria-label="Questions"><Link href="/shop" className="is-main">Shop Now<ArrowRight /></Link><Link href="/faqs">View all FAQs<ArrowRight /></Link></nav></header>
          <ul>{faqs.map(([q, a]) => <li key={q}><details><summary>{q}<span><ChevronDown /></span></summary><p>{a}</p></details></li>)}</ul>
        </div>
      </section>
      {revs.length > 0 && <Link href="#reviews" className="pm-revtab"><Star />Reviews</Link>}
    </>
  );
}
