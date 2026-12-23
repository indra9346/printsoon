import Image from "next/image";
import Link from "next/link";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { Settings } from "@/lib/config";
import { bestSellers } from "@/lib/queries";
import { PmFootList, PmMore } from "./pm-parts";

const SOCIAL = [
  ["Instagram", "instagram", <><rect key="r" x="4" y="4" width="16" height="16" rx="5" /><circle key="c" cx="12" cy="12" r="3.6" /><path key="p" d="M16.6 7.4v.01" /></>],
  ["LinkedIn", "linkedin", <path key="p" d="M6 10v8M6 6v.01M11 18v-8M11 13.5a3 3 0 0 1 6 0V18" />],
  ["Facebook", "facebook", <path key="p" d="M14 20v-9.5c0-1.7.8-2.5 2.5-2.5H17M10 13h6" />],
  ["YouTube", "youtube", <><rect key="r" x="3" y="6" width="18" height="12" rx="4" /><path key="p" d="m10.5 9.5 4 2.5-4 2.5z" /></>],
] as const;

export async function PmFooter({ s }: { s: Settings }) {
  const best = await bestSellers();
  return (
    <footer className="pm-foot ps-foot">
      <div>
        <div className="pm-foot-top">
          <div className="pm-foot-brand">
            <h2>PrintSoon</h2>
            <p>Visiting cards, apparel, signage, labels and corporate gifts, with design support from start to delivery.</p>
            {SOCIAL.some(([, k]) => s[k]) && <ul>{SOCIAL.filter(([, k]) => s[k]).map(([n, k, d]) => <li key={k}><a href={s[k]} target="_blank" rel="noopener" aria-label={n}><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{d}</svg></a></li>)}</ul>}
            <a href={`https://wa.me/${s.whatsapp}`} target="_blank" rel="noopener" className="pm-foot-wa"><MessageCircle />Chat on WhatsApp</a>
          </div>
          <PmFootList title="Help" items={[["/account", "My Account"], ["/cancellation-return-policy", "Cancellation & Return"], ["/refund-policy", "Refund Policy"], ["/delivery-return-policy", "Shipping & Delivery Policy"], ["/terms-conditions", "Terms & Conditions"], ["/privacy-policy", "Privacy Policy"], ["/track-order", "Track Order"]]} />
          <PmFootList title="Best Sellers" items={[...best.slice(0, 6).map((p): [string, string] => [`/product/${p.slug}`, p.name]), ["/shop", "All"]]} />
          <PmFootList title="Our Company" items={[["/about-us", "About Us"], ["/blog", "Blog"], ["/contact", "Contact Us"], ["/quote", "Request a Quote"], ["/faqs", "FAQs"], ["/preview", "Logo Preview"]]} />
        </div>
        <ul className="pm-foot-contact">
          {([[MapPin, "Visit us", s.address, null], [Mail, "Email", s.email, `mailto:${s.email}`], [Phone, "Call us", s.phone, `tel:${s.phone.replace(/\s/g, "")}`]] as const).map(([I, t, v, h]) => <li key={t}><span><I /></span><p><small>{t}</small>{h ? <a href={h}>{v}</a> : <b>{v}</b>}</p></li>)}
        </ul>
        <PmMore>At PrintSoon, we specialise in custom printing and corporate gifting for businesses, startups and individuals. From visiting cards, letterheads, flyers, banners and signboards to printed T-shirts, caps, mugs, labels, shopping bags and employee welcome kits, you can order from a single piece to thousands, choose your own size, finish and material, and get help with your artwork from our design team. Orders are delivered across India.</PmMore>
        <div className="pm-foot-bar">
          <span>© {new Date().getFullYear()} PrintSoon. All rights reserved.</span>
          <a href="https://webhostingbaba.com/" target="_blank" rel="noopener">Designed &amp; Developed by<span><Image src="/home/wh-baba.webp" alt="Web Hosting Baba" width={161} height={40} /></span></a>
        </div>
      </div>
    </footer>
  );
}
