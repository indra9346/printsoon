import { sql } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { rupees } from "@/lib/format";
type M = { month: string; orders: number; paid: string; unpaid: string; cancelled: string };
type P = { name: string; orders: number; total: string };
export default async function Page() {
  await requireAdmin();
  const [[months], [top]] = (await Promise.all([
    db.execute(sql`select date_format(created_at, '%Y-%m') month, count(*) orders, sum(if(paid and status <> 'cancelled', total, 0)) paid, sum(if(not paid and status <> 'cancelled', total, 0)) unpaid, sum(status = 'cancelled') cancelled from orders where created_at >= date_format(now() - interval 11 month, '%Y-%m-01') group by month order by month desc`),
    db.execute(sql`select i.name, count(distinct i.order_id) orders, sum(i.total) total from order_items i join orders o on o.id = i.order_id where o.status <> 'cancelled' and o.created_at >= date_format(now() - interval 11 month, '%Y-%m-01') group by i.name order by sum(i.total) desc limit 15`),
  ])) as unknown as [[M[]], [P[]]];
  const T = ({ head, children }: { head: string[]; children: React.ReactNode }) => <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-line text-left text-xs text-muted">{head.map((h) => <th key={h} className="py-2 pr-4">{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
  return <div className="space-y-6"><h1 className="text-2xl font-bold">Reports</h1><p className="text-sm text-muted">Orders placed on this website in the last 12 months.</p>
    <section className="panel"><h2 className="mb-3 text-lg font-bold">By month</h2><T head={["Month", "Orders", "Paid", "Not paid yet", "Cancelled"]}>{months.map((m) => <tr key={m.month} className="border-b border-line"><td className="py-3 pr-4 font-semibold">{m.month}</td><td className="pr-4">{m.orders}</td><td className="pr-4">{rupees(Number(m.paid))}</td><td className="pr-4">{rupees(Number(m.unpaid))}</td><td>{Number(m.cancelled)}</td></tr>)}</T>{!months.length && <p className="py-6 text-center text-muted">No orders yet.</p>}</section>
    <section className="panel"><h2 className="mb-3 text-lg font-bold">Best-selling products</h2><T head={["Product", "Orders", "Value before discount"]}>{top.map((p) => <tr key={p.name} className="border-b border-line"><td className="py-3 pr-4 font-semibold">{p.name}</td><td className="pr-4">{p.orders}</td><td>{rupees(Number(p.total))}</td></tr>)}</T>{!top.length && <p className="py-6 text-center text-muted">No orders yet.</p>}</section></div>;
}
