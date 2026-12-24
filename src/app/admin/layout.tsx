import "./admin.css";
import type { Metadata } from "next";
import { count, eq, sql } from "drizzle-orm";
import { LogOut, Search } from "lucide-react";
import { logout } from "@/app/actions/account";
import { AdminShell, SiteLink } from "@/components/admin-nav";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { messages, orders, reviews } from "@/lib/schema";
import { canWrite, waiting } from "@/lib/wp-push";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { default: "Admin", template: "%s | PrintSoon Admin" }, robots: { index: false } };
export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const n = async (q: Promise<{ n: number }[]>) => (await q)[0].n;
  const [o, m, r, w] = await Promise.all([
    n(db.select({ n: count() }).from(orders).where(sql`${orders.status} not in ('delivered','cancelled')`)), n(db.select({ n: count() }).from(messages).where(eq(messages.done, false))),
    n(db.select({ n: count() }).from(reviews).where(eq(reviews.approved, false))), canWrite().then(async (y) => (y ? Object.values(await waiting()).reduce((a, b) => a + b, 0) : 0)),
  ]);
  return <AdminShell counts={{ orders: o, messages: m, reviews: r, wordpress: w }} bar={<><form action="/admin/search" className="relative min-w-0 flex-1"><Search aria-hidden className="absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted" /><input name="q" aria-label="Search orders, customers and products" placeholder="Search orders, customers, products" className="field max-w-[460px] !pl-10" /></form><SiteLink /><form action={logout}><button className="btn-line !px-3 sm:!px-5"><LogOut className="size-4" /><span className="max-sm:sr-only">Log out</span></button></form></>}>{children}</AdminShell>;
}
