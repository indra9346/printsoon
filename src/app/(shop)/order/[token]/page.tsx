import type { Metadata } from "next";
import Image from "next/image";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { PageHead } from "@/components/page-head";
import { FLOW, STATUS } from "@/lib/config";
import { db } from "@/lib/db";
import { day, rupees } from "@/lib/format";
import { checkPayments } from "@/lib/orders";
import { getSettings } from "@/lib/queries";
import { orderItems, orders } from "@/lib/schema";
export const metadata: Metadata = { title: "Your Order", robots: { index: false }, referrer: "no-referrer" };
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const find = async () => (/^[a-f0-9]{64}$/.test(token) ? await db.select().from(orders).where(eq(orders.token, token)) : [])[0];
  let o = await find();
  if (!o) notFound();
  if (!o.paid && o.razorpayOrder) {
    await checkPayments(o.id).catch((e) => console.error("Payment check", e.message));
    o = await find();
  }
  const [items, s] = [await db.select().from(orderItems).where(eq(orderItems.orderId, o.id)), await getSettings()];
  const at = FLOW.indexOf(o.status);
  return (
    <><PageHead title={`Order ${o.number}`} sub={`Placed on ${day(o.createdAt)}`} />
      <div className="wrap max-w-4xl space-y-6 py-8">
        <div className={`rounded-2xl p-5 ${o.status === "cancelled" ? "bg-red-50" : "bg-green-50"}`}><p className="text-lg font-bold">{o.status === "cancelled" ? "This order was cancelled." : o.paid ? "Thank you! We received your payment." : "Thank you! We received your order."}</p>{!o.paid && o.status !== "cancelled" && <p className="mt-1 text-sm text-ink">{o.method === "manual" ? "Our team will contact you to confirm the design and share payment details." : "Payment is not confirmed yet. If money was deducted, it usually updates within a few minutes."}</p>}{o.tracking && <p className="mt-2 text-sm font-semibold">Tracking: {o.tracking}</p>}</div>
        {o.status !== "cancelled" && <ol className="panel grid gap-3 sm:grid-cols-6">{FLOW.map((f, i) => <li key={f} aria-current={i === at ? "step" : undefined} className={`flex items-center gap-3 text-xs font-semibold sm:flex-col sm:text-center ${i <= at ? "" : "text-muted"}`}><span className={`grid size-8 shrink-0 place-items-center rounded-full ${i <= at ? "bg-brand-dark text-white" : "bg-mist"}`}>{i < at || o.status === "delivered" ? <Check className="size-4" /> : i + 1}</span>{f === "awaiting_payment" && o.paid ? "Paid" : STATUS[f]}</li>)}</ol>}
        <section className="panel"><h2 className="mb-2 text-lg font-bold">Items</h2><ul className="divide-y divide-line">{items.map((l) => <li key={l.id} className="flex gap-4 py-4 text-sm"><span className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-mist">{l.image && <Image src={l.image} alt="" fill sizes="64px" className="object-cover" />}</span><div className="flex-1"><b>{l.name}</b> × {l.qty}<p className="mt-1 text-xs leading-5 text-muted">{Object.entries(l.attrs).map(([k, v]) => `${k}: ${v}`).join(" · ")}</p>{l.sizes && <p className="text-xs text-muted">Sizes: {Object.entries(l.sizes).map(([k, n]) => `${k} × ${n}`).join(", ")}</p>}{l.fileId && <p className="text-xs text-green-700">✓ Design file received</p>}</div><b>{rupees(l.total)}</b></li>)}</ul>
          <dl className="ml-auto max-w-xs space-y-2 border-t border-line pt-4 text-sm">{[["Subtotal", rupees(o.subtotal)], ...(o.discount ? [["Discount", `−${rupees(o.discount)}`]] : []), ["Shipping", o.shipping ? rupees(o.shipping) : "Free"], ["Total", rupees(o.total)]].map(([k, v]) => <div key={k} className={`flex justify-between ${k === "Total" ? "text-lg font-extrabold" : ""}`}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></section>
        <section className="panel text-sm leading-6"><h2 className="mb-2 text-lg font-bold">Delivery address</h2><p>{o.address.name}<br />{o.address.line1}{o.address.line2 && `, ${o.address.line2}`}<br />{o.address.city}, {o.address.state} {o.address.pincode}<br />{o.address.phone}</p></section>
        <a href={`https://wa.me/${s.whatsapp}?text=${encodeURIComponent(`Hello PrintSoon, my order number is ${o.number}.`)}`} target="_blank" rel="noopener" className="btn-navy w-full sm:w-auto">Ask about this order on WhatsApp</a>
      </div></>
  );
}
