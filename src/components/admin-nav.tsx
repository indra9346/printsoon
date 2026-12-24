"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { BarChart3, FileText, Globe, Home, IndianRupee, LayoutTemplate, Mail, Menu, MessageSquare, Newspaper, Package, Percent, Plug, Rows3, Settings, ShoppingBag, SquareMenu, Star, Users, X, type LucideIcon } from "lucide-react";

export type Counts = Partial<Record<"orders" | "messages" | "reviews" | "wordpress", number>>;
type Item = [href: string, label: string, icon: LucideIcon, count?: keyof Counts];
const GROUPS: [ink: string, title: string, items: Item[]][] = [
  ["home", "", [["/admin", "Overview", Home]]],
  ["sell", "Selling", [["/admin/orders", "Orders", ShoppingBag, "orders"], ["/admin/payments", "Payments", IndianRupee], ["/admin/customers", "Customers", Users], ["/admin/messages", "Messages", MessageSquare, "messages"], ["/admin/coupons", "Coupons", Percent], ["/admin/reports", "Reports", BarChart3]]],
  ["catalogue", "Products", [["/admin/products", "All products", Package], ["/admin/reviews", "Reviews", Star, "reviews"]]],
  ["site", "Website", [["/admin/front", "Front page", LayoutTemplate], ["/admin/menu", "Menu bar", SquareMenu], ["/admin/blog", "Blog", Newspaper], ["/admin/content", "Pages", FileText], ["/admin/format", "Website format", Rows3]]],
  ["link", "Connections", [["/admin/wordpress", "WordPress", Plug, "wordpress"], ["/admin/email", "Email", Mail], ["/admin/settings", "Shop settings", Settings]]],
];
const here = (at: string, h: string) => (h === "/admin" ? at === h : at === h || at.startsWith(`${h}/`));
export const inkOf = (at: string) => GROUPS.find(([, , items]) => items.some(([h]) => here(at, h)))?.[0] ?? "home";

function List({ counts }: { counts: Counts }) {
  const at = usePathname();
  return <nav aria-label="Admin" className="space-y-4 p-3 pb-8">{GROUPS.map(([ink, title, items]) => <div key={ink} className={`ink-${ink}`}>
    {title && <p className="mb-1 px-2 text-[13px] font-semibold text-(--ink)">{title}</p>}
    <ul className="space-y-0.5">{items.map(([h, t, I, c]) => <li key={h}><Link href={h} aria-current={here(at, h) ? "page" : undefined} className="adm-link"><span className="adm-tile"><I className="size-[17px]" /></span>{t}{c && !!counts[c] && <span className="adm-count">{counts[c]}<span className="sr-only"> waiting</span></span>}</Link></li>)}</ul>
  </div>)}</nav>;
}
const Brand = () => <Link href="/admin" className="flex items-center gap-3 border-b border-line px-4 py-3"><Image src="/brand/logo.png" alt="PrintSoon" width={266} height={153} className="h-12 w-auto" /><span className="text-sm font-bold leading-tight">Admin</span></Link>;

/** The menu at the left, and the same menu behind a button on phones. */
export function AdminShell({ counts, bar, children }: { counts: Counts; bar: React.ReactNode; children: React.ReactNode }) {
  const at = usePathname(), box = useRef<HTMLDialogElement>(null);
  useEffect(() => { box.current?.close(); }, [at]);
  return (
    <div className={`adm ink-${inkOf(at)}`}>
      <a href="#work" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3">Skip to content</a>
      <div className="adm-bar" />
      <div className="lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
        <aside className="adm-side sticky top-0 hidden h-screen overflow-y-auto lg:block"><Brand /><List counts={counts} /></aside>
        <div className="min-w-0">
          <header className="flex items-center gap-3 border-b border-line bg-white px-4 py-2.5 sm:px-6">
            <button type="button" aria-label="Open menu" onClick={() => box.current?.showModal()} className="adm-tile !size-11 lg:hidden"><Menu className="size-5" /></button>
            {bar}
          </header>
          <main id="work" className="mx-auto max-w-[1240px] px-4 py-6 sm:px-6">{children}</main>
        </div>
      </div>
      <dialog ref={box} aria-label="Menu" className="adm-menu" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}><button type="button" aria-label="Close menu" onClick={() => box.current?.close()} className="absolute right-3 top-3 grid size-11 place-items-center rounded-xl"><X /></button><Brand /><List counts={counts} /></dialog>
    </div>
  );
}
export const SiteLink = () => <Link href="/" className="btn-line shrink-0 !px-3 sm:!px-5"><Globe className="size-4" /><span className="max-sm:sr-only">View website</span></Link>;
