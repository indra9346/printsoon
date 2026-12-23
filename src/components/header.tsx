"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronDown, Copy, Gift, Heart, Menu, Search, ShoppingCart, Sparkles, Store, Truck, User, X } from "lucide-react";
import type { Card } from "@/lib/queries";
import { rupees } from "@/lib/format";
import { useStore } from "./store";

type MenuGroup = { id: number; label: string; slug: string; items: { label: string; slug: string }[] };

export function CopyCode({ code, className = "" }: { code: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button onClick={() => navigator.clipboard?.writeText(code).then(() => { setDone(true); setTimeout(() => setDone(false), 1800); }, () => {})} className={`inline-flex items-center gap-2 font-extrabold tracking-wide ${className}`}>
      <span aria-live="polite">{done ? "Copied!" : code}</span><Copy className="size-3.5" aria-label="Copy code" />
    </button>
  );
}

export function Announcements({ items, coupon }: { items: string[]; coupon: { code: string; text: string } | null }) {
  const all = [...(coupon ? [coupon.text] : []), ...items];
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  const n = all.length;
  useEffect(() => {
    if (hold || n < 2) return;
    const t = setTimeout(() => setI((i + 1) % n), 4500);
    return () => clearTimeout(t);
  }, [i, hold, n]);
  if (!n) return null;
  return (
    <div role="region" aria-label="Offers" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)} className="relative bg-navy text-white">
      <div className="mx-auto flex h-11 max-w-3xl items-center justify-between px-3 text-[13px] font-semibold">
        <button aria-label="Previous offer" onClick={() => setI((i + n - 1) % n)} className="p-2"><ArrowLeft className="size-4" /></button>
        <p key={i} className="flex animate-rise items-center gap-2 text-center">
          <Gift className="size-4 shrink-0 text-brand" />{all[i]}
          {coupon && i === 0 && <CopyCode code={coupon.code} className="rounded-md bg-brand-dark px-3 py-1 text-xs" />}
        </p>
        <button aria-label="Next offer" onClick={() => setI((i + 1) % n)} className="p-2"><ArrowRight className="size-4" /></button>
      </div>
      {!hold && n > 1 && <span key={`p${i}`} className="absolute bottom-0 left-0 h-0.5 w-full origin-left animate-progress bg-brand" />}
    </div>
  );
}

function SearchBox({ onDone }: { onDone?: () => void }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Card[]>([]);
  const [show, setShow] = useState(false);
  const router = useRouter();
  useEffect(() => {
    if (q.trim().length < 2) return setHits([]);
    const c = new AbortController();
    const t = setTimeout(() => fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: c.signal }).then((r) => r.json()).then(setHits).catch(() => {}), 220);
    return () => { clearTimeout(t); c.abort(); };
  }, [q]);
  const close = () => { setShow(false); onDone?.(); };
  return (
    <form role="search" className="relative w-full" onSubmit={(e) => { e.preventDefault(); if (q.trim()) { router.push(`/search?q=${encodeURIComponent(q.trim())}`); close(); } }} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setShow(false)} onKeyDown={(e) => e.key === "Escape" && setShow(false)}>
      <Search className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-muted" />
      <input type="search" aria-label="Search products" placeholder="What are you looking for?" value={q} onChange={(e) => { setQ(e.target.value); setShow(true); }} onFocus={() => setShow(true)} className="h-11 w-full rounded-full border border-navy/15 bg-mist/60 pl-11 pr-24 text-sm placeholder:text-muted focus:border-brand focus:bg-white focus:outline-none" />
      <button className="absolute right-1 top-1 h-9 rounded-full bg-navy px-5 text-sm font-bold text-white hover:brightness-125">Search</button>
      {show && q.trim().length > 1 && (
        <ul className="absolute inset-x-0 top-full z-50 mt-2 max-h-96 overflow-y-auto rounded-2xl bg-white p-2 shadow-2xl ring-1 ring-navy/10">
          {hits.map((p) => (
            <li key={p.id}><Link href={`/product/${p.slug}`} onClick={close} className="flex items-center gap-3 rounded-xl p-2 hover:bg-mist">
              <span className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-mist">{p.images[0] && <Image src={p.images[0]} alt="" fill sizes="44px" className="object-cover" />}</span>
              <span className="flex-1 text-sm font-semibold">{p.name}</span>
              <span className="text-sm font-bold text-brand-dark">{p.price && p.mode !== "quote" ? rupees(p.price) : "Quote"}</span>
            </Link></li>
          ))}
          {!hits.length && <li className="p-3 text-sm text-muted">No matching products yet. Press Search to look further.</li>}
        </ul>
      )}
    </form>
  );
}

const Badge = ({ n }: { n: number }) => <span className="absolute -right-2 -top-2 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-black px-1 text-[10px] font-bold text-white">{n}</span>;

export function Header({ menu, admin }: { menu: MenuGroup[]; admin: boolean }) {
  const { cart, wish, open } = useStore();
  const path = usePathname();
  const drawer = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const [searching, setSearching] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const enter = (id: number) => { clearTimeout(timer.current); setActive(id); };
  const leave = () => { timer.current = setTimeout(() => setActive(null), 140); };
  useEffect(() => { drawer.current?.close(); setActive(null); setSearching(false); }, [path]);
  return (
    <header className="sticky top-0 z-40 bg-white shadow-[0_1px_3px_rgb(0_0_0/0.1)]">
      <div className="mx-auto flex h-[68px] max-w-[1360px] items-center justify-between gap-4 px-4">
        <button aria-label="Open menu" onClick={() => drawer.current?.showModal()} className="p-2 min-[1100px]:hidden"><Menu className="size-6" /></button>
        <Link href="/" aria-label="PrintSoon home" className="shrink-0"><Image src="/brand/logo.png" alt="PrintSoon – Your print partner" width={266} height={153} priority className="h-14 w-auto" /></Link>
        <div className="hidden max-w-xl flex-1 min-[1100px]:block"><SearchBox /></div>
        <nav aria-label="Account and cart" className="flex items-center gap-5">
          <button aria-label="Search" aria-expanded={searching} onClick={() => setSearching(!searching)} className="min-[1100px]:hidden"><Search className="size-6" /></button>
          {admin && <Link href="/admin" className="rounded-full bg-navy px-4 py-2 text-xs font-bold text-white hover:brightness-125">Admin</Link>}
          <Link href="/account" aria-label="My account" className="hidden hover:text-brand min-[1100px]:block"><User className="size-6" /></Link>
          <Link href="/wishlist" aria-label={`Wishlist, ${wish.length} items`} className="relative hidden hover:text-brand min-[1100px]:block"><Heart className="size-6" /><Badge n={wish.length} /></Link>
          <button aria-label={`Cart, ${cart.count} items`} onClick={open} className="relative mr-2 hover:text-brand"><ShoppingCart className="size-6" /><Badge n={cart.count} /></button>
        </nav>
      </div>
      {searching && <div className="px-4 pb-3 min-[1100px]:hidden"><SearchBox onDone={() => setSearching(false)} /></div>}

      <nav aria-label="Product categories" className="menu-bar hidden border-t border-line min-[1100px]:block">
        <ul className="mx-auto flex max-w-[1720px] items-center justify-center gap-[clamp(3px,2.6vw-23px,26px)] px-3 font-nav text-[clamp(10.5px,2.2vw-16.5px,11.5px)] xl:text-[clamp(11.5px,0.86vw,16px)] font-semibold text-black">
          {menu.map((g, i) => {
            const on = active === g.id;
            return (
              <li key={g.id} className="relative" onMouseEnter={() => enter(g.id)} onMouseLeave={leave} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setActive((a) => (a === g.id ? null : a))} onKeyDown={(e) => { if (e.key === "Escape") { setActive(null); e.currentTarget.querySelector("button")?.focus(); } }}>
                <div className="flex items-center whitespace-nowrap py-3">
                  <Link href={`/${g.slug}`} aria-current={path === `/${g.slug}` ? "page" : undefined} className={`relative after:absolute after:-bottom-1 after:left-0 after:h-[3px] after:rounded after:bg-[linear-gradient(90deg,#e2007f,#7c3aed)] after:transition-all ${on || path === `/${g.slug}` ? "after:w-full" : "after:w-0"}`}>{g.label}</Link>
                  <button aria-label={`Show ${g.label}`} aria-expanded={on} aria-controls={`menu-${g.id}`} onClick={() => setActive(on ? null : g.id)} className="py-1 pl-0.5"><ChevronDown className={`size-4 transition-transform ${on ? "rotate-180" : ""}`} strokeWidth={1.6} /></button>
                </div>
                <div id={`menu-${g.id}`} hidden={!on} className={`absolute top-full z-50 w-60 overflow-hidden rounded-b-[18px] bg-[linear-gradient(#fff_70%,#fbf5ff)] shadow-[0_26px_50px_-20px_rgb(124_58_237/0.45)] ${i > menu.length - 3 ? "right-0" : "left-[-18px]"}`}>
                  <div className="menu-stripe h-1" />
                  <ul className="max-h-[70vh] overflow-y-auto py-2.5 text-[15px] font-normal">
                    {g.items.map((it) => <li key={it.slug}><Link href={`/product/${it.slug}`} onClick={() => setActive(null)} className="block px-5 py-1.5 leading-5 transition-all hover:bg-[#fbf5ff] hover:pl-6 hover:text-[#c0006c]">{it.label}</Link></li>)}
                  </ul>
                </div>
              </li>
            );
          })}
        </ul>
      </nav>

      <dialog ref={drawer} aria-label="Menu" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()} className="m-0 h-dvh max-h-none w-[86%] max-w-sm bg-white p-0 text-navy backdrop:bg-navy/50">
        <div className="flex items-center justify-between border-b border-line p-3"><Image src="/brand/logo.png" alt="PrintSoon" width={266} height={153} className="h-12 w-auto" /><button aria-label="Close menu" onClick={() => drawer.current?.close()} className="p-2"><X /></button></div>
        <div className="menu-stripe h-1" />
        {menu.map((g) => (
          <details key={g.id} name="menu" className="group border-b border-line">
            <summary className="flex list-none items-center justify-between px-4 py-3.5 text-[15px] font-semibold">{g.label}<ChevronDown className="size-5 transition group-open:rotate-180" /></summary>
            <ul className="bg-mist/50 pb-2">
              <li><Link href={`/${g.slug}`} className="block px-6 py-2.5 text-sm font-bold text-brand-dark">View all</Link></li>
              {g.items.map((it) => <li key={it.slug}><Link href={`/product/${it.slug}`} className="block px-6 py-2.5 text-sm">{it.label}</Link></li>)}
            </ul>
          </details>
        ))}
        <ul className="p-4 text-[15px] font-semibold">{[["/preview", "Logo preview"], ["/wishlist", "Wishlist"], ["/account", "My account"], ["/track-order", "Track order"], ["/contact", "Contact us"]].map(([h, t]) => <li key={h}><Link href={h} className="block py-2.5">{t}</Link></li>)}</ul>
      </dialog>
    </header>
  );
}

export function MobileBar() {
  const { cart, open } = useStore();
  const cls = "flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-semibold";
  return (
    <nav aria-label="Quick links" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-white pb-[env(safe-area-inset-bottom)] min-[1100px]:hidden">
      <Link href="/preview" className={cls}><Sparkles className="size-5 text-brand" />Preview</Link>
      <Link href="/shop" className={cls}><Store className="size-5" />Shop</Link>
      <button onClick={open} className={cls}><span className="relative"><ShoppingCart className="size-5" /><Badge n={cart.count} /></span>Cart</button>
      <Link href="/track-order" className={cls}><Truck className="size-5" />Track</Link>
      <Link href="/account" className={cls}><User className="size-5" />Account</Link>
    </nav>
  );
}
