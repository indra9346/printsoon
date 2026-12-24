import Image from "next/image";
import Link from "next/link";
import { desc, eq, inArray } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Check, FileDown, Mail, MessageCircle, Phone, ShoppingBag } from "lucide-react";
import { saveOrder } from "@/app/actions/admin";
import { AForm } from "@/components/admin";
import { Head, PaidTag, StatusTag, Tag, Toggle } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/auth";
import { FLOW, STATUS } from "@/lib/config";
import { db } from "@/lib/db";
import { day, rupees } from "@/lib/format";
import { files, orderItems, orders, payments } from "@/lib/schema";
import { wpUrl } from "@/lib/sync";
import { PaymentTable } from "../../payments/table";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = Number((await params).id);
  const [o] = Number.isInteger(id) ? await db.select().from(orders).where(eq(orders.id, id)) : [];
  if (!o) notFound();
  const [items, pays] = await Promise.all([db.select().from(orderItems).where(eq(orderItems.orderId, id)), db.select().from(payments).where(eq(payments.orderId, id)).orderBy(desc(payments.createdAt))]);
  const ids = items.flatMap((i) => [i.fileId, i.voiceId]).filter((x): x is string => !!x);
  const names = new Map((ids.length ? await db.select().from(files).where(inArray(files.id, ids)) : []).map((f) => [f.id, f.name]));
  const file = (f: string | null, t: string) => f && <a href={`/api/files/${f}`} className="btn-line !min-h-9 !px-3 !py-1 !text-[13px]"><FileDown className="size-4" />{t}: {names.get(f) ?? "file"}</a>;
  const a = o.address, at = FLOW.indexOf(o.status), wp = wpUrl(), rest = o.total - (o.subtotal - o.discount + o.shipping), P = "btn-line !min-h-9 !px-3 !py-1 !text-[13px]";
  return <div className="space-y-6"><Head icon={ShoppingBag} title={`Order ${o.number}`} action={<><StatusTag s={o.status} /><PaidTag o={o} /></>}>{day(o.createdAt)}, {o.source === "wordpress" ? "placed in the WordPress shop" : "placed on this website"}</Head>
    {at >= 0 && <ol className="panel grid grid-cols-3 gap-y-4 sm:grid-cols-6">{FLOW.map((f, i) => <li key={f} aria-current={i === at ? "step" : undefined} className={`flex flex-col items-center gap-1.5 text-center text-[13px] ${i === at ? "font-bold" : i < at ? "font-medium" : "text-muted"}`}><span className={`grid size-9 place-items-center rounded-full text-sm font-bold ${i < at || o.status === "delivered" ? "bg-[#0f8a4f] text-white" : i === at ? "bg-[#c0006c] text-white" : "bg-mist text-muted"}`}>{i < at || o.status === "delivered" ? <Check className="size-4" /> : i + 1}</span>{STATUS[f]}</li>)}</ol>}
    <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]"><div className="space-y-6">
      <section className="panel"><h2 className="font-bold">What was ordered</h2><ul className="divide-y divide-line">{items.map((l) => <li key={l.id} className="flex gap-4 py-4 text-sm"><span className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-mist">{l.image && <Image src={l.image} alt="" fill sizes="64px" className="object-cover" />}</span><div className="min-w-0 flex-1 space-y-1.5"><p className="flex justify-between gap-4"><b>{l.name} × {l.qty}</b><b>{rupees(l.total)}</b></p>{Object.keys(l.attrs).length > 0 && <p className="text-muted">{Object.entries(l.attrs).map(([k, v]) => `${k}: ${v}`).join(", ")}</p>}{l.sizes && <p>Sizes: {Object.entries(l.sizes).map(([k, n]) => `${k} × ${n}`).join(", ")}</p>}{l.note && <p className="whitespace-pre-line rounded-lg bg-amber-50 p-2.5">{l.note}</p>}<p className="flex flex-wrap gap-2">{file(l.fileId, "Design")}{file(l.voiceId, "Voice note")}</p></div></li>)}</ul>
        <dl className="ml-auto max-w-xs space-y-1 border-t border-line pt-4 text-sm">{[["Subtotal", rupees(o.subtotal)], ...(o.discount ? [[`Discount ${o.coupon ?? ""}`, `−${rupees(o.discount)}`]] : []), ["Shipping", o.shipping ? rupees(o.shipping) : "Free"], ...(rest > 0 ? [["Tax and fees", rupees(rest)]] : []), ["Total", rupees(o.total)]].map(([k, v]) => <div key={k} className={`flex justify-between ${k === "Total" ? "pt-1 text-lg font-bold" : ""}`}><dt>{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl></section>
      <section className="panel"><h2 className="mb-2 font-bold">Payment</h2>{pays.length ? <PaymentTable rows={pays.map((p) => ({ p, o }))} noOrder /> : <p className="text-sm">{o.method === "razorpay" ? (o.razorpayPayment ? `Paid through Razorpay, payment ${o.razorpayPayment}.` : o.paid ? "Marked as paid by you." : "The customer opened the online payment but has not finished it.") : o.paid ? "Payment received outside the website." : "The customer pays after you confirm the design. Switch on “Payment received” when the money has arrived."}</p>}</section></div>
    <div className="space-y-6"><section className="panel"><h2 className="mb-4 font-bold">Update order</h2><AForm action={saveOrder}><input type="hidden" name="id" value={o.id} /><div><label className="label" htmlFor="status">Status</label><select id="status" name="status" defaultValue={o.status} className="field">{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div><div><label className="label" htmlFor="tracking">Courier and tracking number</label><input id="tracking" name="tracking" defaultValue={o.tracking ?? ""} className="field" /></div><Toggle name="paid" label="Payment received" on={o.paid} /><Toggle name="email" label="Email the customer when the status changes" on /></AForm></section>
      <section className="panel text-sm leading-6"><h2 className="mb-2 font-bold">Customer</h2><p><b>{a.name}</b><br />{a.line1}{a.line2 && `, ${a.line2}`}<br />{a.city}, {a.state} {a.pincode}</p><p className="mt-1 break-all">{o.phone}<br />{o.email}</p><p className="mt-3 flex flex-wrap gap-2">{o.phone && <><a className={P} href={`tel:+91${o.phone}`}><Phone className="size-4" />Call</a><a className={P} href={`https://wa.me/91${o.phone}`} target="_blank" rel="noopener"><MessageCircle className="size-4" />WhatsApp</a></>}{o.email && <a className={P} href={`mailto:${o.email}`}><Mail className="size-4" />Email</a>}</p>{a.gstin && <p className="mt-3">GSTIN: {a.gstin}</p>}{o.note && <p className="mt-3 rounded-lg bg-amber-50 p-2.5">{o.note}</p>}<Link href={`/order/${o.token}`} className="adm-open mt-3 inline-block">See the customer’s order page</Link></section>
      <section className="panel text-sm"><h2 className="mb-2 font-bold">WordPress</h2>{o.wpOrderId ? <p className="flex flex-wrap items-center gap-2"><Tag tone={o.wpDue ? "wait" : "good"}>{o.wpDue ? "Change waiting" : "Same in both"}</Tag>{wp ? <a className="adm-open" target="_blank" rel="noopener" href={`${wp}/wp-admin/post.php?post=${o.wpOrderId}&action=edit`}>Order #{o.wpOrderId}</a> : `Order #${o.wpOrderId}`}</p> : <p className="text-muted">Only on this website. It is copied to WordPress when both directions are on.</p>}</section></div></div></div>;
}
