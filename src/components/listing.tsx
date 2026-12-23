"use client";
import { useMemo, useState } from "react";
import type { Card } from "@/lib/queries";
import { ProductCard } from "./product-card";
const SORTS = { featured: "Featured", low: "Price: low to high", high: "Price: high to low", name: "Name: A to Z" };
export function Listing({ items }: { items: Card[] }) {
  const [sort, setSort] = useState<keyof typeof SORTS>("featured");
  const [ready, setReady] = useState(false);
  const [n, setN] = useState(24);
  const list = useMemo(() => {
    const l = items.filter((p) => !ready || (p.mode !== "quote" && p.inStock));
    const cost = (p: Card, none: number) => (p.mode === "quote" || !p.price ? none : p.price);
    if (sort === "low") l.sort((a, b) => cost(a, Infinity) - cost(b, Infinity));
    if (sort === "high") l.sort((a, b) => cost(b, -1) - cost(a, -1));
    if (sort === "name") l.sort((a, b) => a.name.localeCompare(b.name));
    return l;
  }, [items, sort, ready]);
  return (
    <div className="wrap py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 text-sm">
        <p className="text-muted" aria-live="polite">{list.length} {list.length === 1 ? "product" : "products"}</p>
        <div className="flex flex-wrap items-center gap-4"><label className="flex items-center gap-2 font-medium"><input type="checkbox" className="size-4 accent-brand" checked={ready} onChange={(e) => setReady(e.target.checked)} />Ready to order</label><select aria-label="Sort products" value={sort} onChange={(e) => setSort(e.target.value as keyof typeof SORTS)} className="rounded-xl border border-navy/20 bg-white px-3 py-2.5 font-medium">{Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
      </div>
      {list.length ? <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">{list.slice(0, n).map((p, i) => <ProductCard key={p.id} p={p} i={i} priority={i < 4} />)}</div> : <p className="py-16 text-center text-muted">No products match. Try turning off the filter.</p>}
      {n < list.length && <div className="mt-8 text-center"><button className="btn-line" onClick={() => setN(n + 24)}>Show more products</button></div>}
    </div>
  );
}
