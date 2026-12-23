"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Heart, Minus, Plus, ShoppingCart, Trash2, X } from "lucide-react";
import { setQty } from "@/app/actions/shop";
import type { Cart, CartLine } from "@/lib/cart";
import { rupees } from "@/lib/format";

const EMPTY: Cart = { lines: [], subtotal: 0, count: 0, problem: false };
type Store = { cart: Cart; ready: boolean; setCart: (c: Cart) => void; open: () => void; wish: string[]; toggleWish: (slug: string) => void };
const Ctx = createContext<Store | null>(null);
export const useStore = () => useContext(Ctx)!;

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<Cart>(EMPTY);
  const [ready, setReady] = useState(false);
  const [wish, setWish] = useState<string[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  useEffect(() => {
    fetch("/api/cart").then((r) => r.json()).then(setCart).catch(() => {}).finally(() => setReady(true));
    try {
      setWish(JSON.parse(localStorage.getItem("ps_wish") ?? "[]"));
    } catch {}
  }, []);
  useEffect(() => dialog.current?.close(), [path]);
  const toggleWish = useCallback((slug: string) => {
    setWish((w) => {
      const n = w.includes(slug) ? w.filter((s) => s !== slug) : [...w, slug];
      try {
        localStorage.setItem("ps_wish", JSON.stringify(n));
      } catch {}
      return n;
    });
  }, []);
  return (
    <Ctx.Provider value={{ cart, ready, setCart, open: () => dialog.current?.showModal(), wish, toggleWish }}>
      {children}
      <dialog ref={dialog} aria-label="Shopping cart" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()} className="m-0 ml-auto h-dvh max-h-none w-full max-w-md bg-white p-0 text-navy backdrop:bg-navy/50">
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-line p-4">
            <h2 className="text-lg font-bold">Your cart ({cart.count})</h2>
            <button aria-label="Close cart" className="rounded-lg p-2 hover:bg-mist" onClick={() => dialog.current?.close()}><X /></button>
          </div>
          <div className="flex-1 overflow-y-auto p-4"><CartLines /></div>
          {cart.count > 0 && (
            <div className="space-y-3 border-t border-line p-4">
              <p className="flex justify-between text-lg font-bold"><span>Subtotal</span><span>{rupees(cart.subtotal)}</span></p>
              <p className="text-xs text-muted">Shipping is calculated at checkout.</p>
              <Link href="/checkout" className="btn-brand w-full">Checkout</Link>
              <Link href="/cart" className="btn-line w-full">View cart</Link>
            </div>
          )}
        </div>
      </dialog>
    </Ctx.Provider>
  );
}

export function CartLines() {
  const { cart, ready } = useStore();
  if (!ready) return <p className="py-10 text-center text-muted">Loading your cart…</p>;
  if (!cart.count)
    return (
      <div className="py-12 text-center">
        <ShoppingCart className="mx-auto mb-4 size-12 text-brand" />
        <p className="text-lg font-bold">Your cart is empty</p>
        <p className="mb-6 mt-1 text-sm text-muted">Add your logo to our best-selling products.</p>
        <Link href="/shop" className="btn-navy">Shop all products</Link>
      </div>
    );
  return <ul className="divide-y divide-line">{cart.lines.map((l) => <Line key={l.id} l={l} />)}</ul>;
}

function Line({ l }: { l: CartLine }) {
  const { setCart } = useStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const change = async (n: number) => {
    setBusy(true);
    setError("");
    try {
      const r = await setQty(l.id, n);
      if ("error" in r) setError(r.error);
      else setCart(r);
    } catch {
      setError("Could not update. Check your connection.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <li className={`flex gap-3 py-4 ${busy ? "opacity-50" : ""}`}>
      <Link href={`/product/${l.slug}`} className="relative size-20 shrink-0 overflow-hidden rounded-xl border border-line bg-mist">{l.image && <Image src={l.image} alt="" fill sizes="80px" className="object-cover" />}</Link>
      <div className="min-w-0 flex-1 text-sm">
        <Link href={`/product/${l.slug}`} className="font-bold hover:text-brand-dark">{l.name}</Link>
        <p className="mt-1 text-xs leading-5 text-muted">{Object.entries(l.attrs).map(([k, v]) => `${k}: ${v}`).join(" · ")}</p>
        {l.sizes && <p className="text-xs text-muted">Sizes: {Object.entries(l.sizes).map(([s, n]) => `${s} × ${n}`).join(", ")}</p>}
        {l.fileName && <p className="truncate text-xs text-ok">✓ {l.fileName}</p>}
        {l.voiceId && <p className="text-xs text-ok">✓ Voice note added</p>}
        {(l.problem || error) && <p role="alert" className="mt-1 text-xs font-semibold text-red-700">{error || l.problem}</p>}
        <div className="mt-2 flex items-center justify-between gap-2">
          {l.fixedQty ? (
            <span className="text-xs font-semibold">{l.pieces} pieces</span>
          ) : (
            <span className="flex items-center rounded-lg border border-line">
              <button aria-label={`Fewer ${l.name}`} disabled={busy || l.qty <= l.minQty} onClick={() => change(l.qty - 1)} className="p-2 disabled:opacity-30"><Minus className="size-4" /></button>
              <span className="min-w-8 text-center font-bold">{l.qty}</span>
              <button aria-label={`More ${l.name}`} disabled={busy} onClick={() => change(l.qty + 1)} className="p-2"><Plus className="size-4" /></button>
            </span>
          )}
          <span className="font-bold">{rupees(l.total)}</span>
          <button aria-label={`Remove ${l.name}`} disabled={busy} onClick={() => change(0)} className="p-2 text-muted hover:text-red-700"><Trash2 className="size-4" /></button>
        </div>
      </div>
    </li>
  );
}

export function WishButton({ slug, name, className = "" }: { slug: string; name: string; className?: string }) {
  const { wish, toggleWish } = useStore();
  const on = wish.includes(slug);
  return (
    <button aria-label={`${on ? "Remove" : "Save"} ${name} ${on ? "from" : "to"} wishlist`} aria-pressed={on} onClick={() => toggleWish(slug)} className={`grid size-9 place-items-center rounded-full bg-white shadow-md hover:text-brand ${className}`}>
      <Heart className={`size-[18px] ${on ? "fill-brand text-brand" : ""}`} />
    </button>
  );
}
