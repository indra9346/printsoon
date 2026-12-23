import Link from "next/link";
import { and, count, desc, eq, ne, sql } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { rupees } from "@/lib/format";
import { mailReady, siteUrl } from "@/lib/mail";
import { razorpayReady } from "@/lib/orders";
import { messages, orders, products, reviews } from "@/lib/schema";
import { OrderTable } from "./orders/table";
export default async function Page() {
  await requireAdmin();
  const n = async (q: Promise<{ n: number }[]>) => (await q)[0].n;
  const [open, paid, msgs, revs, hidden, recent] = await Promise.all([
    n(db.select({ n: count() }).from(orders).where(sql`${orders.status} not in ('delivered','cancelled')`)),
    db.select({ n: sql<string>`coalesce(sum(${orders.total}),0)` }).from(orders).where(and(eq(orders.paid, true), ne(orders.status, "cancelled"), sql`${orders.createdAt} >= date_format(now(),'%Y-%m-01')`)).then((r) => Number(r[0].n)),
    n(db.select({ n: count() }).from(messages).where(eq(messages.done, false))), n(db.select({ n: count() }).from(reviews).where(eq(reviews.approved, false))),
    n(db.select({ n: count() }).from(products).where(eq(products.mode, "quote"))), db.select().from(orders).orderBy(desc(orders.id)).limit(10),
  ]);
  const setup = [!razorpayReady() && "Online payment is off. Add your Razorpay keys to the server settings to turn it on.", !mailReady() && "Emails are off. Add your mailbox details (SMTP) to the server settings to send order and password emails.", !siteUrl().startsWith("https") && "SITE_URL is not set to your https:// address yet."].filter(Boolean);
  return <div className="space-y-8"><h1 className="text-2xl font-bold">Overview</h1>
    {setup.length > 0 && <ul className="space-y-1 rounded-2xl bg-amber-50 p-5 text-sm text-amber-950">{setup.map((s) => <li key={String(s)}>{s}</li>)}</ul>}
    <ul className="grid grid-cols-2 gap-4 lg:grid-cols-5">{([["/admin/orders", "Open orders", open], ["/admin/orders", "Paid this month", rupees(paid)], ["/admin/messages", "New messages", msgs], ["/admin/reviews", "Reviews to approve", revs], ["/admin/products?show=quote", "Products without a price", hidden]] as const).map(([h, t, v]) => <li key={t}><Link href={h} className="panel block hover:border-brand"><b className="block text-2xl">{v}</b><span className="text-sm text-muted">{t}</span></Link></li>)}</ul>
    <section className="panel"><h2 className="mb-3 text-lg font-bold">Latest orders</h2><OrderTable rows={recent} /></section></div>;
}
