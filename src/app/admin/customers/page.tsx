import Link from "next/link";
import { sql } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { rupees } from "@/lib/format";
type Row = { email: string; name: string | null; phone: string | null; orders: string; spent: string; account: number; last: string };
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
  return <div className="space-y-5"><h1 className="text-2xl font-bold">Customers</h1><form className="flex gap-3"><input name="q" aria-label="Search customers" defaultValue={q} placeholder="Name, email or phone" className="field max-w-sm" /><button className="btn-navy">Search</button></form>
    <div className="panel overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-line text-left text-xs text-muted">{["Name", "Email", "Phone", "Orders", "Paid", "Account", "Last seen"].map((h) => <th key={h} className="py-2 pr-4">{h}</th>)}</tr></thead><tbody>{rows.slice(0, 50).map((r) => <tr key={r.email} className="border-b border-line"><td className="py-3 pr-4 font-semibold">{r.name}</td><td className="pr-4">{r.email}</td><td className="pr-4">{r.phone}</td><td className="pr-4">{Number(r.orders) ? <Link className="font-semibold text-brand-dark underline" href={`/admin/orders?${new URLSearchParams({ q: r.email })}`}>{r.orders}</Link> : 0}</td><td className="pr-4">{rupees(Number(r.spent))}</td><td className="pr-4">{r.account ? "Yes" : "Guest"}</td><td>{r.last}</td></tr>)}</tbody></table>{!rows.length && <p className="py-6 text-center text-muted">No customers yet.</p>}</div>
    <div className="flex gap-4 text-sm font-semibold">{page > 1 && <Link className="underline" href={link(page - 1)}>Newer</Link>}{rows.length > 50 && <Link className="underline" href={link(page + 1)}>Older</Link>}</div></div>;
}
