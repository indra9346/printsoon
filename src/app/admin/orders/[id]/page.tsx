import Link from "next/link";
import { eq, inArray } from "drizzle-orm";
import { notFound } from "next/navigation";
import { saveOrder } from "@/app/actions/admin";
import { AForm } from "@/components/admin";
import { requireAdmin } from "@/lib/auth";
import { STATUS } from "@/lib/config";
import { db } from "@/lib/db";
import { day, rupees } from "@/lib/format";
import { files, orderItems, orders } from "@/lib/schema";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = Number((await params).id);
  const [o] = Number.isInteger(id) ? await db.select().from(orders).where(eq(orders.id, id)) : [];
  if (!o) notFound();
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, id));
  const ids = items.flatMap((i) => [i.fileId, i.voiceId]).filter((x): x is string => !!x);
  const names = new Map((ids.length ? await db.select().from(files).where(inArray(files.id, ids)) : []).map((f) => [f.id, f.name]));
  const file = (f: string | null, t: string) => f && <a href={`/api/files/${f}`} className="mr-4 font-semibold text-brand-dark underline">{t}: {names.get(f) ?? "file"}</a>;
  const a = o.address;
  return <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]"><div className="space-y-6"><h1 className="text-2xl font-bold">Order {o.number}<span className="block text-sm font-normal text-muted">{day(o.createdAt)}</span></h1>
    <section className="panel"><ul className="divide-y divide-line">{items.map((l) => <li key={l.id} className="space-y-1 py-4 text-sm"><p className="flex justify-between gap-4"><b>{l.name} × {l.qty}</b><b>{rupees(l.total)}</b></p><p className="text-muted">{Object.entries(l.attrs).map(([k, v]) => `${k}: ${v}`).join(" · ")}</p>{l.sizes && <p>Sizes: {Object.entries(l.sizes).map(([k, n]) => `${k} × ${n}`).join(", ")}</p>}{l.note && <p className="whitespace-pre-line rounded-lg bg-amber-50 p-2">{l.note}</p>}<p>{file(l.fileId, "Design")}{file(l.voiceId, "Voice note")}</p></li>)}</ul><dl className="ml-auto max-w-xs space-y-1 border-t border-line pt-4 text-sm">{[["Subtotal", rupees(o.subtotal)], [`Discount ${o.coupon ?? ""}`, rupees(o.discount)], ["Shipping", rupees(o.shipping)], ["Total", rupees(o.total)]].map(([k, v]) => <div key={k} className="flex justify-between"><dt>{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl></section></div>
    <div className="space-y-6"><section className="panel"><h2 className="mb-4 font-bold">Update order</h2><AForm action={saveOrder}><input type="hidden" name="id" value={o.id} /><div><label className="label" htmlFor="status">Status</label><select id="status" name="status" defaultValue={o.status} className="field">{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div><div><label className="label" htmlFor="tracking">Courier and tracking number</label><input id="tracking" name="tracking" defaultValue={o.tracking ?? ""} className="field" /></div><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="paid" defaultChecked={o.paid} className="size-4 accent-brand" />Payment received</label><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="email" defaultChecked className="size-4 accent-brand" />Email the customer when the status changes</label></AForm></section>
      <section className="panel text-sm leading-6"><h2 className="mb-2 font-bold">Customer</h2><p>{a.name}<br />{a.line1}{a.line2 && `, ${a.line2}`}<br />{a.city}, {a.state} {a.pincode}</p><p className="mt-2"><a className="underline" href={`tel:+91${o.phone}`}>{o.phone}</a> · <a className="underline" href={`https://wa.me/91${o.phone}`} target="_blank" rel="noopener">WhatsApp</a><br /><a className="underline" href={`mailto:${o.email}`}>{o.email}</a></p>{a.gstin && <p className="mt-2">GSTIN: {a.gstin}</p>}{o.note && <p className="mt-2 rounded-lg bg-amber-50 p-2">{o.note}</p>}<p className="mt-3 text-muted">{o.method === "razorpay" ? `Razorpay ${o.razorpayPayment ?? "(payment not completed)"}` : "Pay after design confirmation"}</p><Link href={`/order/${o.token}`} className="mt-3 block font-semibold text-brand-dark underline">See the customer’s order page</Link></section></div></div>;
}
