import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown, MessageCircle } from "lucide-react";
import { Carousel } from "@/components/carousel";
import { Mockup, MOCKUPS, type Kind } from "@/components/mockups";
import { ProductCard, Stars } from "@/components/product-card";
import { Slider } from "@/components/slider";
import { day, rupees } from "@/lib/format";
import { look } from "@/lib/look";
import { bestSellers, getPosts, getSettings, homeReviews } from "@/lib/queries";

const BANNERS = [
  ["1", "/product/visiting-cards-and-stationary-prints", "Visiting cards and stationery: 200 visiting cards, 50 letterheads, 50 flyers, 50 envelopes and 50 stickers"],
  ["2", "/product/custom-t-shirts-caps-combo-offer", "Custom T-shirts and caps: 3 customised T-shirts with your logo front and back, and 3 printed caps"],
  ["3", "/product/single-t-shirt", "A single T-shirt with your favourite design printed on it"],
  ["4", "/product/get-500-visiting-cards", "Get 500 visiting cards on 300 GSM card, printed front and back"],
];
const CIRCLES = [["Stickers", "stickers", "/labels-and-stickers-packaging"], ["Posters", "posters", "/product/posters"], ["Mugs", "mugs", "/product/custom-mugs"], ["Bookmarks", "bookmarks", "/quote?product=Bookmarks"], ["Mouse Pads", "mouse-pads", "/product/mouse-pads"], ["Window Stickers", "window-stickers", "/product/window-stickers"], ["Visiting Cards", "visiting-cards", "/visiting-cards"], ["Water Bottles", "water-bottles", "/product/water-bottles"]];
const NEEDS = [["For Startups", "n-startup", "/startup-branding"], ["Events and Promotions", "n-events", "/events-promotions"], ["Cafe and Restaurant Essentials", "n-cafe", "/cafe-restaurant-essentials"], ["Employee Engagement", "n-employee", "/employee-engagement"]];
const POPULAR = [["New Year Hampers", "p-hampers", "/product/new-years-hampers"], ["Sweatshirts and Hoodies", "p-hoodies", "/product/sweatshirts-hoodies"], ["Photos and Gifts", "p-photos", "/product/photo-frame-prints"], ["Rewards and Recognition", "p-rewards", "/product/rewards-recognitions"]];
const LAUNCHES = [["Premium Polo T-Shirt", "/product/polo-t-shirts"], ["Premium Photo Frame", "/product/photo-frame-prints"], ["Customized Premium Mug", "/product/custom-mugs"], ["Customized Premium Bags", "/shopping-bags"], ["Customized Labels", "/labels-and-stickers-packaging"]];
const BEST = [["Awards & Trophies", "b-awards", "/product/awards-trophies"], ["Drink Essentials", "b-drink", "/drink-essentials"], ["Photo Frames", "b-frames", "/product/photo-frame-prints"], ["Shop Bags", "b-bags", "/shopping-bags"], ["Labels", "b-labels", "/labels-and-stickers-packaging"], ["Shop Business Cards", "b-cards", "/visiting-cards"], ["Mugs", "b-mugs", "/product/custom-mugs"], ["Booklets", "b-booklets", "/product/brochures2"], ["Standees", "b-standees", "/product/standees"]];
const CLIENTS = ["Apollo Hospitals", "Space", "L&T Technology Services", "The Oxford Medical College, Hospital & Research Centre", "A.V. Multispeciality Hospital", "Make My Garden", "Risaya Academy", "One Digital Centricity", "BMS Institute of Technology & Management", "Sabic", "Autumn Leaves", "Samarth Biorigins"];
const WHY = [["High-Quality Printing", "We use advanced printing technology and premium materials to ensure sharp colors, clean finishes, and long-lasting prints."], ["Fast Turnaround Time", "PrintSoon lives up to its name—quick processing and on-time delivery without compromising quality."], ["Affordable Pricing", "Competitive pricing with transparent costs, making professional printing accessible for businesses of all sizes."], ["Customization & Flexibility", "Tailored designs, sizes, and finishes to perfectly match your brand and requirements."], ["Professional Design Support", "Our creative team helps you transform ideas into impactful print designs."], ["Customer-First Approach", "Dedicated support and clear communication from order to delivery."]];
const POINTS = ["Over 18 years of experience delivering expert printing solutions", "One of India’s leading print and gifting platforms offering complete end-to-end services", "Flexible order quantities starting from a single unit, perfect for trials, pilot campaigns, and custom requirements", "Designed to scale with startups, SMEs, and large enterprises through fully personalized offerings", "PrintSoon empowers businesses with reliable, high-quality printing solutions.", "From single custom orders to enterprise-scale requirements, we deliver with speed and precision."];
const DEMO: [Kind, string][] = [["tshirt", "#f2a0c0"], ["hoodie", "#b9bdc6"], ["cap", "#ffffff"], ["mug", "#ffffff"], ["card", "#ffffff"], ["bag", "#ffffff"]];
const wide = "mx-auto max-w-[1408px] px-3 py-[18px] sm:px-4";

const Title = ({ children }: { children: string }) => <h2 data-rev className="ps-title mb-6"><span className="ps-text">{children}</span></h2>;

function Tiles({ items, group, big }: { items: string[][]; group: number; big?: boolean }) {
  return (
    <ul className={`grid grid-cols-2 gap-2.5 sm:gap-5 ${big ? "md:grid-cols-3" : "lg:grid-cols-4"}`}>
      {items.map(([title, img, href], i) => (
        <li key={img}><Link href={href} className={`${look(i, group)} block h-full p-1.5 pb-3 sm:p-0 sm:pb-3`}>
          <span className={`block overflow-hidden rounded-xl sm:rounded-none ${big ? "aspect-[4/3] sm:aspect-[432/386]" : "aspect-[4/3] sm:aspect-[318/200]"}`}>
            {/* Small, already compressed pictures; the moving ones must be served as they are. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/home/${img}.webp`} alt="" loading="lazy" decoding="async" className="ps-zoom size-full object-cover" />
          </span>
          <span className="ps-name ps-under block px-2 pt-2.5 text-center text-[13px] font-bold leading-tight sm:pt-4 sm:text-lg">{title}</span>
        </Link></li>
      ))}
    </ul>
  );
}

export default async function Home() {
  const [best, revs, posts, s] = await Promise.all([bestSellers(), homeReviews(), getPosts(), getSettings()]);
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
      <h1 className="sr-only">PrintSoon: custom printing and corporate gifts with your logo</h1>

      <section aria-label="Offers" className={`${wide} pt-3.5`}>
        <div className="ps-banner">
          <Slider label="Offers" delay={5000} arrows className="[--gap:0px] [--per:1]">
            {BANNERS.map(([n, href, alt], i) => (
              <Link key={n} href={href} className="block">
                <picture>
                  <source media="(max-width: 767px)" srcSet={`/home/phone-${n}.webp`} width={750} height={800} />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/home/banner-${n}.webp`} alt={alt} width={1600} height={400} fetchPriority={i ? "auto" : "high"} className="block h-auto w-full" />
                </picture>
              </Link>
            ))}
          </Slider>
        </div>
      </section>

      <section className={wide}>
        <Title>Explore All Categories</Title>
        <Slider label="Categories" delay={1000} className="[--gap:12px] [--per:3] sm:[--gap:30px] sm:[--per:4] lg:[--per:7.5]">
          {CIRCLES.map(([t, img, href], i) => (
            <Link key={t} href={href} className={`ps-circle ps-p${(i % 6) + 1} mx-auto block max-w-[104px] sm:max-w-none`}>
              <span className="ps-ring mx-auto w-[78px] sm:w-auto"><span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/home/c-${img}.webp`} fetchPriority="low" alt="" width={250} height={250} className="block h-auto w-full rounded-full" />
              </span></span>
              <span className="mt-1 flex min-h-11 items-center justify-center gap-1.5 rounded-[5px] bg-white px-1 text-center text-[11.5px] font-bold leading-tight sm:min-h-[60px] sm:text-sm lg:justify-between lg:px-3.5"><span className="lg:flex-1">{t}</span><i className="ps-go hidden size-10 shrink-0 place-items-center rounded-full bg-[#f3f3f5] lg:grid"><ArrowRight className="size-4" /></i></span>
            </Link>
          ))}
        </Slider>
      </section>

      <section className={wide}><Title>Shop By Business Needs</Title><Tiles items={NEEDS} group={0} /></section>
      <section className={wide}><Title>Popular Categories</Title><Tiles items={POPULAR} group={4} /></section>

      <section className={wide}>
        <Title>New Launches</Title>
        <Slider label="New launches" delay={2000} arrows dots className="[--gap:12px] [--per:1.15] sm:[--gap:20px] sm:[--per:2] lg:[--per:3]">
          {LAUNCHES.map(([t, href], i) => <Link key={t} href={href} className="block overflow-hidden rounded-2xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/home/launch-${i + 1}.webp`} fetchPriority="low" alt={t} width={474} height={208} className="block h-auto w-full" />
          </Link>)}
        </Slider>
      </section>

      <section className={wide}><Title>Best Sellers</Title><Tiles items={BEST} group={2} big /></section>

      <section className={wide}>
        <Title>Our Happy Customers</Title>
        <Slider label="Our customers" delay={2200} speed={1000} className="[--gap:8px] [--per:3] sm:[--gap:15px] sm:[--per:4]">
          {CLIENTS.map((c, i) => <div key={c} className="p-0.5 pb-5"><div className={`${look(i, 4)} grid h-[76px] place-items-center p-1.5 sm:h-[170px] sm:p-3`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/home/logo-${i + 1}.webp`} fetchPriority="low" alt={c} width={300} height={150} className="ps-logo max-h-full w-auto max-w-full rounded-lg object-contain" />
          </div></div>)}
        </Slider>
      </section>

      <section className={wide}>
        <Title>Why Choose Us</Title>
        <ul className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {WHY.map(([t, d], i) => <li key={t} className={`${look(i, 2)} flex gap-5 p-[18px] sm:p-6`}>
            <span className="ps-icon size-20 shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/home/why-${i + 1}.webp`} alt="" width={60} height={60} loading="lazy" className="size-[52px] object-contain" />
            </span>
            <span><h3 className="mb-1.5 text-lg font-bold leading-6 text-(--at)">{t}</h3><p className="text-[15px] leading-6 text-ink">{d}</p></span>
          </li>)}
        </ul>
      </section>

      <section className={wide}>
        <Link href="/shopping-bags" data-rev className="ps-tilt block overflow-hidden rounded-[24px] shadow-card">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/home/strip-bags.webp" alt="Precision bag printing services: custom bag printing with vibrant colours and durable finishes" width={1600} height={400} loading="lazy" className="block h-28 w-full object-cover object-right sm:h-auto" />
        </Link>
      </section>

      <section className={wide}>
        <Title>Why Printsoon</Title>
        <div className="grid items-center gap-8 lg:grid-cols-2">
          <div data-rev className="ps-soft p-5 sm:p-8">
            <ul className="space-y-3 text-[15px] font-medium leading-6 text-navy">{POINTS.map((p) => <li key={p} className="flex gap-3"><Check className="mt-0.5 size-5 shrink-0 text-brand" strokeWidth={3} />{p}</li>)}</ul>
            <p className="mt-5 leading-7 text-ink">We make printing simple, personalized, and high-quality without stretching your budget. From marketing collaterals and branded merchandise to corporate gifting kits, PrintSoon delivers consistent quality and seamless service.</p>
          </div>
          <div data-rev><Image src="/home/why-printsoon.webp" alt="T-shirt, cap, ID card, paper bag and cup printed with your artwork" width={400} height={400} sizes="400px" className="mx-auto h-auto w-full max-w-[560px]" /></div>
        </div>
      </section>

      <section className={wide}>
        <Title>Order Online</Title>
        <Carousel head={<div className="flex items-center justify-between gap-4"><p className="text-[15px] text-ink">Our most ordered products, with prices.</p><Link href="/shop" className="shrink-0 border-b-2 border-brand pb-1 text-sm font-bold">View all</Link></div>}>{best.map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}</Carousel>
      </section>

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

      {revs.length > 0 && (
        <section className={wide}>
          <Title>What Our Customers Say</Title>
          <Carousel item="w-[78%] sm:w-[300px]" head={<p className="text-[15px] text-ink">Reviews from people who ordered with PrintSoon.</p>}>
            {revs.map((r, i) => <figure key={r.id} className={`${look(i, 1)} flex h-full flex-col p-5`}><Stars value={r.rating} /><blockquote className="my-3 line-clamp-5 flex-1 text-sm leading-6 text-ink">{r.body}</blockquote><figcaption className="text-[13px] font-semibold">{r.name}{r.verified && <span className="ml-2 rounded bg-green-100 px-2 py-0.5 text-[11px] text-green-800">✓ Verified</span>}<Link href={`/product/${r.slug}`} className="mt-2 block truncate border-t border-line pt-2 text-xs text-muted hover:text-brand-dark">{r.product}</Link></figcaption></figure>)}
          </Carousel>
        </section>
      )}

      {posts.length > 0 && (
        <section className={wide}>
          <Title>Inside PrintSoon</Title>
          <Carousel item="w-[84%] sm:w-[405px]" head={<p className="text-[15px] text-ink">Branding ideas and product insights from our team.</p>} foot={<Link href="/blog" className="btn-line">Read all articles<ArrowRight className="size-4" /></Link>}>
            {posts.slice(0, 6).map((p, i) => <Link key={p.id} href={`/blog/${p.slug}`} className={`${look(i, 2)} block h-full`}><span className="relative block aspect-[16/10] overflow-hidden">{p.image && <Image src={p.image} alt="" fill sizes="405px" className="ps-zoom object-cover" />}</span><span className="block p-5"><b className="ps-name line-clamp-2 min-h-12 leading-6">{p.title}</b><span className="mt-3 flex justify-between text-xs"><b>Read story →</b><span className="text-muted">{day(p.date)}</span></span></span></Link>)}
          </Carousel>
        </section>
      )}

      <section className={wide}>
        <Title>Questions and Answers</Title>
        <div className="grid items-start gap-3 lg:grid-cols-2">{faqs.map(([q, a], i) => <details key={q} className={`${look(i, 3)} ps-flat group`}><summary className="flex list-none items-center justify-between gap-4 p-4 text-[15px] font-semibold">{q}<ChevronDown className="size-5 shrink-0 text-(--at) transition group-open:rotate-180" /></summary><p className="px-4 pb-4 text-sm leading-6 text-ink">{a}</p></details>)}</div>
      </section>

      <section className={`${wide} pb-14 pt-8`}>
        <div data-rev className="mx-auto max-w-3xl text-center">
          <h2 className="ps-text text-[28px] font-extrabold leading-tight">Ready to Bring Your Ideas to Print?</h2>
          <p className="mt-3 leading-7 text-ink">Order online with PrintSoon, visit our partner locations, or connect with our team for quick assistance. Whether it’s your very first business card, custom packaging labels, or a complete employee welcome kit, we’re here to make it happen.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-4"><Link href="/shop" className="btn-brand">Shop All Products<ArrowRight className="size-4" /></Link><Link href="/contact" className="btn-line"><MessageCircle className="size-4" />Talk to us</Link></div>
        </div>
      </section>
    </>
  );
}
