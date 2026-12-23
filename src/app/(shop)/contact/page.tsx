import type { Metadata } from "next";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { MessageForm } from "@/components/forms";
import { PageHead } from "@/components/page-head";
import { getSettings } from "@/lib/queries";
export const metadata: Metadata = { title: "Contact Us", alternates: { canonical: "/contact" } };
export default async function Page() {
  const s = await getSettings();
  const rows = [[MapPin, "Office", s.address, ""], [Mail, "Email", s.email, `mailto:${s.email}`], [Phone, "Call us", s.phone, `tel:${s.phone.replace(/\s/g, "")}`], [MessageCircle, "WhatsApp", "Place your order on WhatsApp", `https://wa.me/${s.whatsapp}`]] as const;
  return <><PageHead title="Contact Us" sub="Tell us what you want to print. We are happy to help." /><div className="wrap grid gap-8 py-10 lg:grid-cols-2"><ul className="space-y-3">{rows.map(([I, t, v, h]) => <li key={t} className="panel flex items-center gap-4"><span className="grid size-11 place-items-center rounded-xl bg-peach text-brand"><I /></span><p><span className="block text-xs text-muted">{t}</span>{h ? <a href={h} className="font-bold hover:text-brand-dark">{v}</a> : <b>{v}</b>}</p></li>)}</ul><div className="panel"><h2 className="mb-4 text-xl font-bold">Send a message</h2><MessageForm kind="contact" /></div></div></>;
}
