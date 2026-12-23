import type { Metadata } from "next";
import Link from "next/link";
import { logout } from "@/app/actions/account";
import { AdminNav } from "@/components/admin";
import { requireAdmin } from "@/lib/auth";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin", robots: { index: false } };
export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <div className="min-h-screen bg-mist/50"><header className="bg-navy text-white"><div className="wrap flex items-center justify-between gap-4 py-3"><Link href="/admin" className="text-lg font-bold">PrintSoon Admin</Link><div className="flex items-center gap-4 text-sm"><Link href="/" className="hover:underline">View website</Link><form action={logout}><button className="hover:underline">Log out</button></form></div></div><div className="wrap pb-2"><AdminNav /></div></header><main className="wrap py-8">{children}</main></div>;
}
