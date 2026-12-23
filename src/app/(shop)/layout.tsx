import Image from "next/image";
import Link from "next/link";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Announcements, Header, MobileBar } from "@/components/header";
import { PmFooter } from "@/components/pm-footer";
import { PmOffers } from "@/components/pm-parts";
import { Scene } from "@/components/scene";
import { StoreProvider } from "@/components/store";
import { currentUser } from "@/lib/auth";
import { bannerCoupon, getMenu, getSettings, productsBySlugs } from "@/lib/queries";
import { rupees } from "@/lib/format";

export const dynamic = "force-dynamic";
export const viewport = { themeColor: "#b5139c" };
const QUICK = { "cotton-t-shirt-men": "T-Shirts", "custom-mugs": "Mugs", "printed-caps": "Caps", "employee-welcome-kit": "Welcome Kits" } as Record<string, string>;
const col = "mb-4 text-xl font-bold";
export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [menu, s, c, user] = await Promise.all([getMenu(), getSettings(), bannerCoupon(), currentUser()]);
  const pm = s.format === "printmine";
  const quick = pm ? (await productsBySlugs(Object.keys(QUICK))).map((p): [string, string] => [`/product/${p.slug}`, QUICK[p.slug]]) : undefined;
  quick?.splice(2, 0, ["/#best-sellers", "Best Sellers"]);
  const offers = { items: s.announcements, coupon: c && { code: c.code, text: `Get ${c.type === "percent" ? `${c.value}%` : rupees(c.value)} OFF${c.firstOrderOnly ? " your first order" : ""}` } };
  const wa = `https://wa.me/${s.whatsapp}`;
  const social = ([["Instagram", s.instagram], ["Facebook", s.facebook], ["YouTube", s.youtube], ["LinkedIn", s.linkedin]] as const).filter(([, u]) => u);
  const links = (items: [string, string][]) => <ul className="space-y-2.5 text-sm text-white/95">{items.map(([h, t]) => <li key={h}><Link href={h} className="hover:text-white hover:underline">{t}</Link></li>)}</ul>;
  return (
    <div className={pm ? "shop pm" : "shop"}><StoreProvider>
      <Scene />
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3">Skip to content</a>
      {pm ? <PmOffers {...offers} /> : <Announcements {...offers} />}
      <Header menu={menu} admin={user?.role === "admin"} phone={s.phone} whatsapp={s.whatsapp} quick={quick} />
      <main id="main">{children}</main>
      {pm ? <PmFooter s={s} /> : <footer className="ps-foot pb-36 lg:pb-8">
        <div className="relative mx-auto grid max-w-[1304px] gap-10 px-4 py-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div>
            <Link href="/" aria-label="PrintSoon home" className="mb-5 grid h-32 max-w-[320px] place-items-center rounded-[22px] bg-white shadow-[0_18px_36px_-18px_rgb(91_14_122/0.8)]"><Image src="/brand/logo.png" alt="PrintSoon – Your print partner" width={266} height={153} className="h-24 w-auto" /></Link>
            <p className="mb-5 max-w-xs text-sm leading-6 text-white/95">Your print partner for visiting cards, apparel, signage, labels and corporate gifts, with design support from start to delivery.</p>
            {social.length > 0 && <ul className="mb-5 flex flex-wrap gap-2 text-xs font-semibold">{social.map(([n, u]) => <li key={n}><a href={u} target="_blank" rel="noopener" className="block rounded-full border border-white/25 px-3 py-2 hover:bg-white/10">{n}</a></li>)}</ul>}
            <a href={wa} target="_blank" rel="noopener" className="btn-line"><MessageCircle className="size-4" />Chat on WhatsApp</a>
          </div>
          <div><h2 className={col}>Terms & Policies</h2>{links([["/account", "My Account"], ["/track-order", "Track Order"], ["/cancellation-return-policy", "Cancellation & Return"], ["/refund-policy", "Refund Policy"], ["/delivery-return-policy", "Delivery Policy"], ["/terms-conditions", "Terms & Conditions"], ["/privacy-policy", "Privacy Policy"]])}</div>
          <div><h2 className={col}>Shop</h2>{links([...menu.map((m): [string, string] => [`/${m.slug}`, m.label]), ["/shop", "All products"]])}</div>
          <div><h2 className={col}>Our Company</h2>{links([["/about-us", "About Us"], ["/blog", "Blog"], ["/contact", "Contact Us"], ["/quote", "Request a Quote"], ["/faqs", "FAQs"], ["/preview", "Logo Preview"]])}</div>
        </div>
        <div className="relative mx-auto max-w-[1304px] px-4">
          <div className="grid gap-6 border-y border-white/15 py-8 text-sm sm:grid-cols-3">
            {([[MapPin, "Visit us", s.address, null], [Mail, "Email", s.email, `mailto:${s.email}`], [Phone, "Call us", s.phone, `tel:${s.phone.replace(/\s/g, "")}`]] as const).map(([I, t, v, h]) => <div key={t} className="flex gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/20"><I className="size-4" /></span><p><span className="block text-xs uppercase tracking-wider text-white/90">{t}</span>{h ? <a href={h} className="hover:underline">{v}</a> : v}</p></div>)}
          </div>
          <div className="flex flex-col items-center gap-4 pt-7 text-sm">
            <a href="https://webhostingbaba.com/" target="_blank" rel="noopener" className="group flex flex-col items-center gap-3 text-base font-semibold sm:flex-row sm:gap-4">Designed &amp; Developed by
              <span className="rounded-2xl bg-white p-2 shadow-[0_14px_28px_-14px_rgb(58_29_92/0.9)] transition duration-300 group-hover:-translate-y-1"><Image src="/home/wh-baba.webp" alt="Web Hosting Baba" width={193} height={48} className="h-12 w-[193px]" /></span>
            </a>
            <p>© {new Date().getFullYear()} PrintSoon. All rights reserved.</p>
          </div>
        </div>
      </footer>}
      <a href={wa} target="_blank" rel="noopener" aria-label="Chat with us on WhatsApp" className="fixed bottom-20 right-4 z-30 grid size-13 place-items-center rounded-full bg-[#16a34a] p-3.5 text-white shadow-xl transition hover:scale-105 lg:bottom-6"><MessageCircle /></a>
      <MobileBar />
    </StoreProvider></div>
  );
}
