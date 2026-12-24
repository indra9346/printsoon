import type { Metadata } from "next";
import Link from "next/link";
import { sql } from "drizzle-orm";
import { Users } from "lucide-react";
import { Empty, Head, Pager, Tag } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { rupees } from "@/lib/format";
type Row = { email: string; name: string | null; phone: string | null; orders: string; spent: string; account: number; last: string };
export const metadata: Metadata = { title: "Customers" };
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  await requireAdmin();
  const s = await searchParams, q = String(s.q ?? "").trim().slice(0, 80), page = Math.max(1, parseInt(s.page ?? "1", 10) || 1);
  const t = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  // One line per email, whether the person ordered as a guest, made an account, or both.
  const [rows] = (await db.execute(sql`
    select x.email, max(x.name) name, max(x.phone) phone, sum(x.n) orders, sum(x.paid) spent, max(x.account) account, date_format(max(x.at), '%Y-%m-%d') last from (
      select email, json_unquote(json_extract(address, '$.name')) name, phone, 1 n, if(paid and status <> 'cancelled', total, 0) paid, 0 account, created_at at from orders
      union all select email, name, phone, 0, 0, 1, created_at from users where role = 'customer'
    ) x where x.email like ${t} or x.name like ${t} or x.phone like ${t} group by x.email order by max(x.at) desc limit 51 offset ${(page - 1) * 50}`)) as unknown as [Row[]];
  const link = (p: number) => `/admin/customers?${new URLSearchParams({ q, page: String(p) })}`;
  return <div className="space-y-5"><Head icon={Users} title="Customers">Everyone who ordered or made an account. One line for each email address.</Head><form className="flex gap-3"><input name="q" aria-label="Search customers" defaultValue={q} placeholder="Name, email or phone" className="field max-w-sm" /><button className="btn-navy">Search</button></form>
    <div className="panel overflow-x-auto"><table className="whitespace-nowrap"><thead><tr>{["Name", "Email", "Phone", "Orders", "Paid", "Account", "Last seen"].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.slice(0, 50).map((r) => <tr key={r.email}><td className="font-semibold">{r.name}</td><td>{r.email && <a className="underline" href={`mailto:${r.email}`}>{r.email}</a>}</td><td>{r.phone && <a className="underline" href={`https://wa.me/91${r.phone.slice(-10)}`} target="_blank" rel="noopener">{r.phone}</a>}</td><td>{Number(r.orders) ? <Link className="adm-open" href={`/admin/orders?${new URLSearchParams({ q: r.email })}`}>{r.orders}</Link> : 0}</td><td>{rupees(Number(r.spent))}</td><td><Tag tone={r.account ? "info" : "plain"}>{r.account ? "Account" : "Guest"}</Tag></td><td>{r.last}</td></tr>)}</tbody></table>{!rows.length && <Empty>{q ? "Nobody matches." : "No customers yet."}</Empty>}</div>
    <Pager page={page} more={rows.length > 50} link={link} /></div>;
}
