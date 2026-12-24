import type { Metadata } from "next";
import { sql } from "drizzle-orm";
import { BarChart3 } from "lucide-react";
import { Bars } from "@/components/admin-actions";
import { Empty, Head, Tabs } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { rupees } from "@/lib/format";
export const metadata: Metadata = { title: "Reports" };
type M = { month: string; orders: number; paid: string; unpaid: string; cancelled: string };
type P = { name: string; orders: number; total: string };
type S = { state: string; orders: number; total: string };
const SPAN: Record<string, [string, number]> = { "3": ["Last 3 months", 3], "": ["Last 12 months", 12], "24": ["Last 24 months", 24] };
export default async function Page({ searchParams }: { searchParams: Promise<{ months?: string }> }) {
  await requireAdmin();
  const k = (await searchParams).months ?? "", [name, n] = SPAN[k] ?? SPAN[""], from = sql`date_format(now() - interval ${sql.raw(String(n - 1))} month, '%Y-%m-01')`;
  const [[months], [top], [states]] = (await Promise.all([
    db.execute(sql`select date_format(created_at, '%Y-%m') month, count(*) orders, sum(if(paid and status <> 'cancelled', total, 0)) paid, sum(if(not paid and status <> 'cancelled', total, 0)) unpaid, sum(status = 'cancelled') cancelled from orders where created_at >= ${from} group by month order by month desc`),
    db.execute(sql`select i.name, count(distinct i.order_id) orders, sum(i.total) total from order_items i join orders o on o.id = i.order_id where o.status <> 'cancelled' and o.created_at >= ${from} group by i.name order by sum(i.total) desc limit 15`),
    db.execute(sql`select json_unquote(json_extract(address, '$.state')) state, count(*) orders, sum(total) total from orders where status <> 'cancelled' and created_at >= ${from} group by state order by sum(total) desc limit 10`),
  ])) as unknown as [[M[]], [P[]], [S[]]];
  const sum = (f: (m: M) => number) => months.reduce((a, m) => a + f(m), 0), paid = sum((m) => Number(m.paid)), orders = sum((m) => m.orders - Number(m.cancelled)), value = paid + sum((m) => Number(m.unpaid));
  const label = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "short", year: "2-digit", timeZone: "UTC" });
  const now = new Date(Date.now() + 5.5 * 3600_000), line = Array.from({ length: n }, (_, i) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (n - 1 - i), 1)).toISOString().slice(0, 7)).map((m) => { const r = months.find((x) => x.month === m); return { name: label(m), value: Number(r?.paid ?? 0), text: rupees(Number(r?.paid ?? 0)), sub: `${r?.orders ?? 0} ${r?.orders === 1 ? "order" : "orders"}` }; });
  const T = ({ head, children }: { head: string[]; children: React.ReactNode }) => <div className="relative overflow-x-auto"><table><thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
  return <div className="space-y-6"><Head icon={BarChart3} title="Reports">What was ordered and paid, from this website and from orders copied from WordPress.</Head>
    <Tabs at={k ? `/admin/reports?months=${k}` : "/admin/reports"} items={Object.entries(SPAN).map(([x, [t]]) => [x ? `/admin/reports?months=${x}` : "/admin/reports", t])} />
    <dl className="panel grid gap-y-4 !py-4 sm:grid-cols-3 sm:divide-x sm:divide-line">{[["Paid", rupees(paid)], ["Orders", String(orders)], ["Average order", orders ? rupees(Math.round(value / orders / 100) * 100) : "₹0"]].map(([a, b]) => <div key={a} className="flex flex-col-reverse sm:px-5"><dt className="text-sm text-muted">{a}</dt><dd className="text-2xl font-bold">{b}</dd></div>)}</dl>
    <section className="panel"><h2 className="mb-3 text-lg font-bold">{name}</h2><Bars data={line} label="Paid each month" /></section>
    <section className="panel"><h2 className="mb-2 text-lg font-bold">By month</h2>{months.length ? <T head={["Month", "Orders", "Paid", "Not paid yet", "Cancelled"]}>{months.map((m) => <tr key={m.month}><td className="font-semibold">{label(m.month)}</td><td>{m.orders}</td><td>{rupees(Number(m.paid))}</td><td>{rupees(Number(m.unpaid))}</td><td>{Number(m.cancelled)}</td></tr>)}</T> : <Empty>No orders in this time.</Empty>}</section>
    <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]"><section className="panel"><h2 className="mb-2 text-lg font-bold">Best-selling products</h2>{top.length ? <T head={["Product", "Orders", "Value before discount"]}>{top.map((p) => <tr key={p.name}><td className="font-semibold">{p.name}</td><td>{p.orders}</td><td>{rupees(Number(p.total))}</td></tr>)}</T> : <Empty>No orders in this time.</Empty>}</section>
      <section className="panel"><h2 className="mb-2 text-lg font-bold">Where customers are</h2>{states.length ? <T head={["State", "Orders", "Value"]}>{states.map((x) => <tr key={x.state}><td className="font-semibold">{x.state || "Not given"}</td><td>{x.orders}</td><td>{rupees(Number(x.total))}</td></tr>)}</T> : <Empty>No orders in this time.</Empty>}</section></div></div>;
}
