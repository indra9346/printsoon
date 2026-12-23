import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Star } from "lucide-react";
import type { Card } from "@/lib/queries";
import { off, rupees } from "@/lib/format";
import { quantityOption } from "@/lib/pricing";
import { WishButton } from "./store";

export const packLabel = (v: string) => {
  const m = /^(\d+)\s*([a-z]*)/i.exec(v);
  if (!m) return v;
  const n = +m[1], unit = m[2] || "pc";
  return `${n} ${unit}${n > 1 ? "s" : ""}`;
};
/** "for 100 pcs", "per pc" */
export function priceNote(p: Pick<Card, "mode" | "options" | "minQty">) {
  if (p.mode === "flat") return p.minQty > 1 ? `per pc · min ${p.minQty}` : "per pc";
  const q = quantityOption(p);
  return q ? `for ${packLabel(q.values[0])}` : "onwards";
}
export function Stars({ value }: { value: number }) {
  return <span role="img" aria-label={`${value.toFixed(1)} out of 5 stars`} className="flex">{[1, 2, 3, 4, 5].map((i) => <Star key={i} className={`size-3.5 ${i <= Math.round(value) ? "fill-star text-star" : "text-line"}`} />)}</span>;
}
export function ProductCard({ p, priority }: { p: Card; priority?: boolean }) {
  const pct = p.price && p.regular ? off(p.price, p.regular) : 0;
  const priced = p.mode !== "quote" && p.price && p.inStock;
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[18px] border border-line bg-white transition hover:-translate-y-1 hover:shadow-card">
      <Link href={`/product/${p.slug}`} tabIndex={-1} aria-hidden className="relative block aspect-square overflow-hidden bg-mist">
        {p.images[0] ? <Image src={p.images[0]} alt="" fill priority={priority} sizes="(max-width:640px) 50vw, 300px" className="object-cover transition duration-500 group-hover:scale-105" /> : <span className="grid h-full place-items-center p-4 text-center text-sm font-semibold text-muted">{p.name}</span>}
      </Link>
      {pct > 0 && <span className="absolute left-3 top-3 rounded-full bg-navy px-2.5 py-1 text-[11px] font-bold text-white">{pct}% OFF</span>}
      <WishButton slug={p.slug} name={p.name} className="absolute right-3 top-3" />
      <div className="flex flex-1 flex-col p-3.5">
        <h3 className="line-clamp-2 min-h-10 text-[15px] font-bold leading-5"><Link href={`/product/${p.slug}`} className="hover:text-brand-dark">{p.name}</Link></h3>
        {!!p.reviews && <p className="mt-1 flex items-center gap-1.5 text-xs text-muted"><Stars value={p.rating!} /><b className="text-navy">{p.rating!.toFixed(1)}</b>({p.reviews})</p>}
        <p className="mb-3 mt-2 text-xs font-medium">
          {priced ? <><b className="text-xl font-extrabold text-brand-dark">{rupees(p.price!)}</b> {priceNote(p)}</> : <b className="text-base text-brand-dark">{p.inStock ? "Price on request" : "Out of stock"}</b>}
        </p>
        <Link href={`/product/${p.slug}`} aria-label={`${priced ? "Order" : "View"} ${p.name}`} className="mt-auto flex items-center justify-center gap-2 rounded-[9px] bg-navy py-2.5 text-[13px] font-bold text-white hover:brightness-125">{priced ? "Order Now" : p.inStock ? "Get a Quote" : "View Details"}<ArrowRight className="size-3.5" /></Link>
      </div>
    </article>
  );
}
export const Grid = ({ items }: { items: Card[] }) => <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">{items.map((p, i) => <ProductCard key={p.id} p={p} priority={i < 4} />)}</div>;
