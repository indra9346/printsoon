import type { Metadata } from "next";
import { and, count, desc, eq, like, or, sql, type SQL } from "drizzle-orm";
import { ShoppingBag } from "lucide-react";
import { Head, Pager, Tabs } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/auth";
import { STATUS } from "@/lib/config";
import { db } from "@/lib/db";
import { orders, type OrderStatus } from "@/lib/schema";
import { OrderTable } from "./table";
export const metadata: Metadata = { title: "Orders" };
const PAY: Record<string, string> = { "": "Paid and not paid", paid: "Paid", unpaid: "Not paid" }, FROM: Record<string, string> = { "": "Both shops", site: "This website", wordpress: "WordPress shop" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const s = await searchParams;
  const q = String(s.q ?? "").trim().slice(0, 80), status = String(s.status ?? ""), pay = String(s.pay ?? ""), from = String(s.from ?? ""), page = Math.max(1, parseInt(s.page ?? "1", 10) || 1);
  const w: (SQL | undefined)[] = [];
  if (q) { const t = `%${q.replace(/[\\%_]/g, "\\$&")}%`; w.push(or(like(orders.number, t), like(orders.email, t), like(orders.phone, t), sql`json_unquote(json_extract(${orders.address}, '$.name')) like ${t}`)); }
  if (pay === "paid" || pay === "unpaid") w.push(eq(orders.paid, pay === "paid"));
  if (from === "site" || from === "wordpress") w.push(eq(orders.source, from));
  const all = and(...w);
  if (status in STATUS) w.push(eq(orders.status, status as OrderStatus));
  const [rows, counts] = await Promise.all([db.select().from(orders).where(and(...w)).orderBy(desc(orders.createdAt), desc(orders.id)).limit(51).offset((page - 1) * 50), db.select({ s: orders.status, n: count() }).from(orders).where(all).groupBy(orders.status)]);
  const link = (x: Record<string, string>) => { const p = new URLSearchParams(Object.entries({ q, status, pay, from, ...x }).filter(([, v]) => v)); return `/admin/orders${p.size ? `?${p}` : ""}`; };
  const n = (k: string) => counts.find((c) => c.s === k)?.n ?? 0;
  return <div className="space-y-5"><Head icon={ShoppingBag} title="Orders">Open an order to change its status, add a tracking number or see the customer’s design files.</Head>
    <Tabs at={link({})} items={[[link({ status: "" }), "All", counts.reduce((a, c) => a + c.n, 0)], ...Object.entries(STATUS).map(([k, v]): [string, string, number] => [link({ status: k }), v, n(k)])]} />
    <form className="flex flex-wrap gap-3">{status && <input type="hidden" name="status" value={status} />}<input name="q" aria-label="Search orders" defaultValue={q} placeholder="Order number, name, email or phone" className="field max-w-sm" /><select name="pay" aria-label="Payment" defaultValue={pay} className="field max-w-48">{Object.entries(PAY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select><select name="from" aria-label="Ordered on" defaultValue={from} className="field max-w-48">{Object.entries(FROM).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select><button className="btn-navy">Search</button></form>
    <div className="panel"><OrderTable rows={rows.slice(0, 50)} /></div><Pager page={page} more={rows.length > 50} link={(p) => link({ page: String(p) })} /></div>;
}
