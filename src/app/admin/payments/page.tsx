import type { Metadata } from "next";
import { and, count, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { IndianRupee } from "lucide-react";
import { forgetRazorpay, saveRazorpay } from "@/app/actions/site";
import { AForm, ConfirmButton } from "@/components/admin";
import { DoButton } from "@/components/admin-actions";
import { Empty, Head, Pager, Tabs, Tag } from "@/components/admin-ui";
import { Copy } from "@/components/wordpress";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { rupees } from "@/lib/format";
import { siteUrl } from "@/lib/mail";
import { hookSecret, rzpKeys } from "@/lib/razorpay";
import { orders, payments } from "@/lib/schema";
import { OrderTable } from "../orders/table";
import { PaymentTable } from "./table";
export const metadata: Metadata = { title: "Payments" };
export default async function Page({ searchParams }: { searchParams: Promise<{ show?: string; page?: string }> }) {
  await requireAdmin();
  const s = await searchParams, show = ["failed", "refunded", "collect"].includes(s.show ?? "") ? s.show! : "", page = Math.max(1, parseInt(s.page ?? "1", 10) || 1);
  const keys = await rzpKeys(), off = (page - 1) * 50;
  const owed = and(eq(orders.paid, false), eq(orders.method, "manual"), ne(orders.status, "cancelled"));
  const [[sum], [due], n, list, collect, secret] = await Promise.all([
    db.select({ got: sql<string>`coalesce(sum(if(${payments.status} in ('captured','refunded') and ${payments.createdAt} >= date_format(now(),'%Y-%m-01'), ${payments.amount} - ${payments.refunded}, 0)),0)`, back: sql<string>`coalesce(sum(if(${payments.createdAt} >= date_format(now(),'%Y-%m-01'), ${payments.refunded}, 0)),0)` }).from(payments),
    db.select({ n: count(), sum: sql<string>`coalesce(sum(${orders.total}),0)` }).from(orders).where(owed),
    db.select({ s: sql<string>`if(${payments.refunded} > 0, 'refunded', ${payments.status})`, n: count() }).from(payments).groupBy(sql`1`),
    show === "collect" ? [] : db.select({ p: payments, o: { id: orders.id, number: orders.number, address: orders.address } }).from(payments).innerJoin(orders, eq(orders.id, payments.orderId)).where(show === "failed" ? inArray(payments.status, ["failed", "created"]) : show === "refunded" ? sql`${payments.refunded} > 0` : undefined).orderBy(desc(payments.createdAt)).limit(51).offset(off),
    show === "collect" ? db.select().from(orders).where(owed).orderBy(desc(orders.createdAt)).limit(51).offset(off) : [],
    keys ? hookSecret() : "",
  ]);
  const c = (...k: string[]) => n.filter((x) => k.includes(x.s)).reduce((a, x) => a + x.n, 0);
  const link = (k: string, p = 1) => { const q = new URLSearchParams({ ...(k && { show: k }), ...(p > 1 && { page: String(p) }) }); return `/admin/payments${q.size ? `?${q}` : ""}`; };
  const test = keys?.id.startsWith("rzp_test_");
  return <div className="space-y-6"><Head icon={IndianRupee} title="Payments" action={keys && <DoButton what="razorpay" busy="Checking…">Check with Razorpay</DoButton>}>Every Razorpay payment and refund for this website and for orders from your WordPress shop, and the orders you still have to collect money for.</Head>
    <dl className="panel grid gap-y-4 !py-4 sm:grid-cols-3 sm:divide-x sm:divide-line">{[["Received online this month", rupees(Number(sum.got))], ["Given back this month", rupees(Number(sum.back))], [`To collect from ${due.n} ${due.n === 1 ? "order" : "orders"}`, rupees(Number(due.sum))]].map(([k, v]) => <div key={k} className="flex flex-col-reverse sm:px-5"><dt className="text-sm text-muted">{k}</dt><dd className="text-2xl font-bold">{v}</dd></div>)}</dl>
    <Tabs at={link(show)} items={[[link(""), "Online payments", n.reduce((a, x) => a + x.n, 0)], [link("failed"), "Failed or not finished", c("failed", "created")], [link("refunded"), "Refunds", c("refunded")], [link("collect"), "To collect", due.n]]} />
    <section className="panel">{show === "collect" ? (collect.length ? <OrderTable rows={collect.slice(0, 50)} /> : <Empty>No order is waiting for a payment.</Empty>) : list.length ? <PaymentTable rows={list.slice(0, 50)} /> : <Empty>{keys ? "No payments here yet. They appear by themselves when customers pay." : "Connect Razorpay below. Payments then appear here by themselves."}</Empty>}</section>
    <Pager page={page} more={list.length > 50 || collect.length > 50} link={(p) => link(show, p)} />
    <section className="panel space-y-4" id="razorpay"><div className="flex flex-wrap items-center gap-3"><h2 className="text-lg font-bold">Razorpay</h2><Tag tone={keys && !test ? "good" : "wait"}>{keys ? (test ? "Test mode" : "On") : "Off"}</Tag></div>
      {keys ? <><p className="text-sm">Connected with the key <b>{keys.id.slice(0, 12)}…{keys.id.slice(-4)}</b>{keys.from === "server" ? ", set on the server." : "."} {test ? "This is a test key, so no real money moves. Change to a live key before customers order." : "Customers can pay by UPI, card, net banking and wallet."}</p>{keys.from === "admin" && <form action={forgetRazorpay}><ConfirmButton text="Turn off online payment? Customers can then only choose to pay later." className="btn-line">Disconnect</ConfirmButton></form>}
        <details className="border-t border-line pt-4"><summary className="font-semibold">Instant updates from Razorpay</summary><div className="mt-3 space-y-4 text-sm"><p>Without this, the website asks Razorpay every few minutes. With it, a payment shows here at once, even if the customer closed the page.</p><ol className="list-decimal space-y-1 pl-5"><li>In the Razorpay dashboard, open <b>Account &amp; Settings</b>, then <b>Webhooks</b>, and add a new webhook. Keep the one your WordPress shop uses.</li><li>Paste the address and the secret below.</li><li>Tick <b>payment.authorized</b>, <b>payment.captured</b>, <b>payment.failed</b>, <b>order.paid</b> and <b>refund.processed</b>, then save.</li></ol><Copy label="Webhook URL" value={`${siteUrl()}/api/razorpay/webhook`} /><Copy label="Webhook secret" value={secret} secret /></div></details></>
        : <><p className="max-w-[72ch] text-sm">Use the same Razorpay account as your WordPress shop. In the Razorpay dashboard, open <b>Account &amp; Settings</b>, then <b>API keys</b>, and paste both values here. The secret is stored encrypted and never shown again.</p><AForm action={saveRazorpay} submit="Connect Razorpay"><div className="grid gap-4 sm:grid-cols-2"><div><label className="label" htmlFor="keyId">Key ID</label><input id="keyId" name="keyId" placeholder="rzp_live_…" autoComplete="off" className="field" /></div><div><label className="label" htmlFor="keySecret">Key Secret</label><input id="keySecret" name="keySecret" type="password" autoComplete="new-password" className="field" /></div></div></AForm><p className="text-sm text-muted">Lost the secret? Razorpay only shows it once. Making a new key switches off the old one, so the WordPress shop needs the new key as well.</p></>}</section></div>;
}
