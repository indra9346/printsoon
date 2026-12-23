"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Card } from "@/lib/queries";
import { rupees } from "@/lib/format";
import { Grid } from "./product-card";
import { CartLines, useStore } from "./store";
export function CartPage() {
  const { cart } = useStore();
  return <div className={`wrap grid gap-8 py-8 ${cart.count ? "lg:grid-cols-[1.6fr_1fr]" : ""}`}><div className="panel !py-2"><CartLines /></div>{cart.count > 0 && <aside className="h-fit space-y-4 rounded-2xl bg-mist/70 p-5"><p className="flex justify-between text-xl font-extrabold"><span>Subtotal</span><span>{rupees(cart.subtotal)}</span></p><p className="text-sm text-muted">Add a coupon and see shipping at checkout.</p><Link href="/checkout" className="btn-brand w-full">Proceed to checkout</Link><Link href="/shop" className="btn-line w-full">Continue shopping</Link></aside>}</div>;
}
export function WishPage() {
  const { wish, ready } = useStore();
  const [items, setItems] = useState<Card[] | null>(null);
  useEffect(() => {
    if (!wish.length) return setItems([]);
    fetch(`/api/search?slugs=${encodeURIComponent(wish.join(","))}`).then((r) => r.json()).then(setItems, () => setItems([]));
  }, [wish]);
  if (!ready || !items) return <p className="wrap py-16 text-center text-muted">Loading…</p>;
  return <div className="wrap py-8">{items.length ? <Grid items={items} /> : <div className="py-14 text-center"><p className="mb-6 text-lg font-semibold">Nothing saved yet. Tap the heart on any product to keep it here.</p><Link href="/shop" className="btn-navy">Browse products</Link></div>}</div>;
}
