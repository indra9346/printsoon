import type { Metadata } from "next";
import Link from "next/link";
import { Settings } from "lucide-react";
import { saveSettings } from "@/app/actions/admin";
import { AForm } from "@/components/admin";
import { Head, Toggle } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/auth";
import { STATES } from "@/lib/config";
import { getSettings } from "@/lib/queries";
export const metadata: Metadata = { title: "Shop settings" };
export default async function Page() {
  await requireAdmin();
  const s = await getSettings();
  const F = ({ n, l, v }: { n: string; l: string; v: string | number }) => <div><label className="label" htmlFor={n}>{l}</label><input id={n} name={n} defaultValue={v} className="field" /></div>;
  const S = ({ title, text, children }: { title: string; text: string; children: React.ReactNode }) => <section className="panel grid gap-x-8 gap-y-4 lg:grid-cols-[250px_1fr]"><div><h2 className="text-lg font-bold">{title}</h2><p className="mt-1 text-sm text-muted">{text}</p></div><div className="space-y-4">{children}</div></section>;
  return <div className="space-y-5"><Head icon={Settings} title="Shop settings">Used on every page, in emails and at checkout.</Head><AForm action={saveSettings} className="space-y-5">
    <S title="Contact" text="Shown at the top and bottom of the website."><div className="grid gap-4 sm:grid-cols-2"><F n="phone" l="Phone" v={s.phone} /><F n="whatsapp" l="WhatsApp number (with 91)" v={s.whatsapp} /><F n="email" l="Shop email" v={s.email} /><F n="address" l="Address" v={s.address} /></div></S>
    <S title="Top bar" text="Short messages that move across the top."><div><label className="label" htmlFor="announcements">Top bar messages, one per line</label><textarea id="announcements" name="announcements" rows={4} defaultValue={s.announcements.join("\n")} className="field" /></div></S>
    <S title="Shipping" text="Worked out by itself at checkout."><div className="grid gap-4 sm:grid-cols-2"><F n="shippingFlat" l="Shipping charge (₹)" v={s.shippingFlat / 100} /><F n="freeAbove" l="Free shipping from (₹)" v={s.freeAbove / 100} /><div><label className="label" htmlFor="homeState">Home state</label><select id="homeState" name="homeState" defaultValue={s.homeState} className="field">{STATES.map((x) => <option key={x}>{x}</option>)}</select></div><F n="homeFreeAbove" l="Free in home state from (₹)" v={s.homeFreeAbove / 100} /></div></S>
    <S title="Payment" text="How customers can pay."><Toggle name="payLater" label="Let customers order now and pay after design confirmation" on={s.payLater} /><p className="text-sm">Online payment is set up in <Link href="/admin/payments#razorpay" className="adm-open">Payments</Link>.</p></S>
    <S title="Social media" text="Links at the bottom. Leave empty to hide one."><div className="grid gap-4 sm:grid-cols-2"><F n="instagram" l="Instagram link" v={s.instagram} /><F n="facebook" l="Facebook link" v={s.facebook} /><F n="youtube" l="YouTube link" v={s.youtube} /><F n="linkedin" l="LinkedIn link" v={s.linkedin} /></div></S></AForm></div>;
}
