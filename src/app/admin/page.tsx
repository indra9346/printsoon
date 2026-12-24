import Link from "next/link";
import { and, count, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { ArrowRight, Home } from "lucide-react";
import { Bars } from "@/components/admin-actions";
import { Head, Tag } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/auth";
import { FLOW, STATUS } from "@/lib/config";
import { db } from "@/lib/db";
import { rupees } from "@/lib/format";
import { mailReady, siteUrl } from "@/lib/mail";
import { getSettings } from "@/lib/queries";
import { rzpKeys } from "@/lib/razorpay";
import { messages, orders, products, reviews } from "@/lib/schema";
import { getState, wpUrl } from "@/lib/sync";
import { canWrite, waiting } from "@/lib/wp-push";
import { OrderTable } from "./orders/table";
/** One colour for each stop of the production line, in the order of a print run. */
const STOP = ["#f0a020", "#00a3e0", "#7c3aed", "#e6007e", "#2f6bff", "#0f8a4f"];
export default async function Page() {
  const me = await requireAdmin();
  const n = async (q: Promise<{ n: number }[]>) => (await q)[0].n;
  const [stops, slips, msgs, revs, quote, noPic, recent, [days], rzp, mail, both, s, sync, unpaid] = await Promise.all([
    db.select({ status: orders.status, n: count(), sum: sql<string>`sum(${orders.total})` }).from(orders).where(ne(orders.status, "cancelled")).groupBy(orders.status),
    db.select({ id: orders.id, status: orders.status, address: orders.address, number: orders.number }).from(orders).where(inArray(orders.status, FLOW.slice(0, 5))).orderBy(desc(orders.id)).limit(60),
    n(db.select({ n: count() }).from(messages).where(eq(messages.done, false))), n(db.select({ n: count() }).from(reviews).where(eq(reviews.approved, false))),
    n(db.select({ n: count() }).from(products).where(and(eq(products.mode, "quote"), eq(products.published, true)))), n(db.select({ n: count() }).from(products).where(and(sql`${products.images} = '[]'`, eq(products.published, true)))),
    db.select().from(orders).orderBy(desc(orders.createdAt), desc(orders.id)).limit(8),
    db.execute(sql`select date_format(created_at, '%Y-%m-%d') d, count(*) n, sum(total) t from orders where status <> 'cancelled' and created_at >= curdate() - interval 13 day group by d`) as unknown as Promise<[{ d: string; n: number; t: string }[]]>,
    rzpKeys(), mailReady(), canWrite(), getSettings(), getState(), n(db.select({ n: count() }).from(orders).where(and(eq(orders.paid, false), eq(orders.method, "manual"), ne(orders.status, "cancelled")))),
  ]);
  const todo = both ? Object.values(await waiting()).reduce((a, b) => a + b, 0) : 0;
  const jobs = ([[msgs, "/admin/messages", msgs === 1 ? "message or quote to answer" : "messages and quotes to answer"], [unpaid, "/admin/payments?show=collect", unpaid === 1 ? "order to collect payment for" : "orders to collect payment for"], [revs, "/admin/reviews", revs === 1 ? "review to approve" : "reviews to approve"], [quote, "/admin/products?show=quote", quote === 1 ? "product without a price" : "products without a price"], [noPic, "/admin/products?show=noimage", noPic === 1 ? "product without a picture" : "products without a picture"], [todo, "/admin/wordpress", todo === 1 ? "change waiting for WordPress" : "changes waiting for WordPress"]] as [number, string, string][]).filter(([c]) => c);
  const last = Array.from({ length: 14 }, (_, i) => new Date(Date.now() - (13 - i) * 864e5)).map((d) => { const r = days.find((x) => x.d === d.toISOString().slice(0, 10)); return { name: d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }), value: Number(r?.t ?? 0), text: rupees(Number(r?.t ?? 0)), sub: `${r?.n ?? 0} ${r?.n === 1 ? "order" : "orders"}` }; });
  const links: [string, string, "good" | "wait" | "bad" | "plain", string, string][] = [
    ["/admin/payments", "Online payment", rzp ? (rzp.id.startsWith("rzp_test_") ? "wait" : "good") : "wait", rzp ? (rzp.id.startsWith("rzp_test_") ? "Test mode" : "On") : "Off", rzp ? "Customers pay through Razorpay." : "Connect Razorpay so customers can pay when they order."],
    ["/admin/wordpress", "WordPress", !wpUrl() ? "plain" : both ? "good" : "wait", !wpUrl() ? "Not set" : both ? "Both ways" : "One way", both ? "Changes go in both directions." : sync.problems.length ? "The last check found problems." : "Products come from WordPress. Nothing is sent back yet."],
    ["/admin/email", "Email", mail ? "good" : "wait", mail ? "On" : "Off", mail ? "Order and password emails are sent." : "Add your mailbox so customers get order emails."],
    ["/admin/format", "Website format", "plain", s.format === "printmine" ? "PrintMine format" : "PrintSoon style", "How the front page is arranged."],
  ];
  return <div className="space-y-6"><Head icon={Home} title={`Hello, ${me.name.split(" ")[0]}`}>{jobs.length ? "Here is where every order stands, and what is waiting for you." : "Here is where every order stands. Nothing is waiting for you."}</Head>
    {!siteUrl().startsWith("https") && <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-950">SITE_URL is not set to your https:// address yet.</p>}
    <section className="panel !p-0" aria-labelledby="line"><h2 id="line" className="px-5 pt-4 text-lg font-bold">Orders in production</h2>
      <div className="adm-line px-1">{FLOW.map((f, i) => { const x = stops.find((r) => r.status === f), own = slips.filter((o) => o.status === f); return <Link key={f} href={`/admin/orders?status=${f}`} className="adm-stop" style={{ ["--stop" as string]: STOP[i] }}><span className="adm-num">{x?.n ?? 0}</span><b className="mt-2.5 text-sm">{STATUS[f]}</b><span className="text-[13px] text-muted">{x ? rupees(Number(x.sum)) : "No orders"}</span>{own.slice(0, 2).map((o) => <span key={o.id} className="adm-slip"><b className="block truncate">{o.address.name}</b>{o.number}</span>)}{own.length > 2 && f !== "delivered" && <span className="mt-1.5 text-xs text-muted">and {(x?.n ?? own.length) - 2} more</span>}</Link>; })}</div></section>
    <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
      <section className="panel"><h2 className="mb-3 text-lg font-bold">Last 14 days</h2><Bars data={last} label="Value of orders" /></section>
      <section className="panel"><h2 className="mb-1 text-lg font-bold">Waiting for you</h2>{jobs.length ? <ul>{jobs.map(([c, h, t]) => <li key={h} className="border-b border-line last:border-0"><Link href={h} className="group flex items-center gap-3 py-2.5 text-sm"><b className="grid h-9 min-w-9 place-items-center rounded-lg bg-[#ffeaf4] px-2 text-base text-[#c0006c]">{c}</b><span className="flex-1 font-medium group-hover:underline">{t}</span><ArrowRight className="size-4 text-muted" /></Link></li>)}</ul> : <p className="py-6 text-sm text-muted">You are all caught up.</p>}</section>
    </div>
    <section aria-labelledby="conn"><h2 id="conn" className="mb-3 text-lg font-bold">Connections</h2><ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{links.map(([h, t, tone, st, text]) => <li key={h}><Link href={h} className="panel block h-full !p-4 hover:border-[#7c3aed]"><span className="flex items-center justify-between gap-2"><b>{t}</b><Tag tone={tone}>{st}</Tag></span><span className="mt-1.5 block text-[13px] leading-5 text-muted">{text}</span></Link></li>)}</ul></section>
    <section className="panel"><div className="mb-2 flex items-center justify-between"><h2 className="text-lg font-bold">Latest orders</h2><Link href="/admin/orders" className="adm-open text-sm">All orders</Link></div><OrderTable rows={recent} /></section></div>;
}
