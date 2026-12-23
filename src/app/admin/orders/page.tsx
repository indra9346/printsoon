import Link from "next/link";
import { and, desc, eq, like, or, type SQL } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { STATUS } from "@/lib/config";
import { db } from "@/lib/db";
import { orders, type OrderStatus } from "@/lib/schema";
import { OrderTable } from "./table";
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string }> }) {
  await requireAdmin();
  const s = await searchParams;
  const q = String(s.q ?? "").trim().slice(0, 80), status = String(s.status ?? ""), page = Math.max(1, parseInt(s.page ?? "1", 10) || 1);
  const w: (SQL | undefined)[] = [];
  if (q) { const t = `%${q.replace(/[\\%_]/g, "\\$&")}%`; w.push(or(like(orders.number, t), like(orders.email, t), like(orders.phone, t))); }
  if (status in STATUS) w.push(eq(orders.status, status as OrderStatus));
  const rows = await db.select().from(orders).where(and(...w)).orderBy(desc(orders.id)).limit(51).offset((page - 1) * 50);
  const link = (p: number) => `/admin/orders?${new URLSearchParams({ q, status, page: String(p) })}`;
  return <div className="space-y-5"><h1 className="text-2xl font-bold">Orders</h1><form className="flex flex-wrap gap-3"><input name="q" aria-label="Search orders" defaultValue={q} placeholder="Order number, email or phone" className="field max-w-sm" /><select name="status" aria-label="Status" defaultValue={status} className="field max-w-48"><option value="">All statuses</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select><button className="btn-navy">Search</button></form><div className="panel"><OrderTable rows={rows.slice(0, 50)} /></div><div className="flex gap-4 text-sm font-semibold">{page > 1 && <Link className="underline" href={link(page - 1)}>Newer</Link>}{rows.length > 50 && <Link className="underline" href={link(page + 1)}>Older</Link>}</div></div>;
}
