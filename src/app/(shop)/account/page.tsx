import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { logout } from "@/app/actions/account";
import { PasswordForm, ProfileForm } from "@/components/auth-forms";
import { PageHead } from "@/components/page-head";
import { requireUser } from "@/lib/auth";
import { STATUS } from "@/lib/config";
import { db } from "@/lib/db";
import { day, rupees } from "@/lib/format";
import { orders } from "@/lib/schema";
export const metadata: Metadata = { title: "My Account", robots: { index: false } };
export default async function Page() {
  const u = await requireUser();
  const list = await db.select().from(orders).where(eq(orders.userId, u.id)).orderBy(desc(orders.id)).limit(100);
  return <><PageHead title={`Hello, ${u.name.split(" ")[0]}`} sub={u.email} /><div className="wrap grid gap-8 py-8 lg:grid-cols-[1.6fr_1fr]"><section className="panel h-fit"><h2 className="mb-3 text-lg font-bold">My orders</h2>{list.length ? <ul className="divide-y divide-line">{list.map((o) => <li key={o.id}><Link href={`/order/${o.token}`} className="flex flex-wrap items-center justify-between gap-2 py-4 text-sm hover:text-brand-dark"><span><b>{o.number}</b><span className="block text-xs text-muted">{day(o.createdAt)}</span></span><span className="rounded-full bg-mist px-3 py-1 text-xs font-semibold">{STATUS[o.status]}</span><b>{rupees(o.total)}</b></Link></li>)}</ul> : <p className="py-6 text-sm text-muted">No orders yet. <Link href="/shop" className="font-bold text-brand-dark underline">Start shopping</Link></p>}</section><div className="space-y-6">{u.role === "admin" && <Link href="/admin" className="btn-navy w-full">Open admin</Link>}<section className="panel"><h2 className="mb-3 text-lg font-bold">My details</h2><ProfileForm name={u.name} phone={u.phone ?? ""} /></section><section className="panel"><h2 className="mb-3 text-lg font-bold">Password</h2><PasswordForm /></section><form action={logout}><button className="btn-line w-full">Log out</button></form></div></div></>;
}
