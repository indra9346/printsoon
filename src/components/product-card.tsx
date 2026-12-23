import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Star } from "lucide-react";
import type { Card } from "@/lib/queries";
import { off, rupees } from "@/lib/format";
import { quantityOption } from "@/lib/pricing";
import { look } from "@/lib/look";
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
export function ProductCard({ p, i = p.id, priority }: { p: Card; i?: number; priority?: boolean }) {
  const pct = p.price && p.regular ? off(p.price, p.regular) : 0;
  const priced = p.mode !== "quote" && p.price && p.inStock;
  return (
    <article className={`${look(i, 1)} ps-product flex h-full flex-col p-2.5 pb-3.5`}>
      <Link href={`/product/${p.slug}`} tabIndex={-1} aria-hidden className="relative block aspect-square overflow-hidden rounded-2xl bg-white">
        {p.images[0] ? <Image src={p.images[0]} alt="" fill priority={priority} sizes="(max-width:640px) 50vw, 300px" className="ps-zoom object-cover" /> : <span className="grid h-full place-items-center p-4 text-center text-sm font-semibold text-muted">{p.name}</span>}
      </Link>
      {pct > 0 && <span className="ps-off absolute left-4 top-4 rounded-full bg-[linear-gradient(135deg,#ff6a13,#ffa416_55%,#ffc21a)] px-2.5 py-1 text-[11px] font-extrabold text-[#5a2200]">{pct}% OFF</span>}
      <WishButton slug={p.slug} name={p.name} className="ps-wish absolute right-4 top-4" />
      <div className="flex flex-1 flex-col px-1 pt-3.5">
        <h3 className="line-clamp-2 min-h-10 text-[15px] font-bold leading-5"><Link href={`/product/${p.slug}`} className="ps-name">{p.name}</Link></h3>
        {!!p.reviews && <p className="mt-1 flex items-center gap-1.5 text-xs text-muted"><Stars value={p.rating!} /><b className="text-navy">{p.rating!.toFixed(1)}</b>({p.reviews})</p>}
        <p className="mb-3 mt-2 text-xs font-medium">
          {priced ? <><b className="text-xl font-extrabold text-(--at)">{rupees(p.price!)}</b> {priceNote(p)}</> : <b className="text-base text-(--at)">{p.inStock ? "Price on request" : "Out of stock"}</b>}
        </p>
        <Link href={`/product/${p.slug}`} aria-label={`${priced ? "Order" : "View"} ${p.name}`} className="btn-brand mt-auto !min-h-10 !px-3 !py-2 !text-[13px]">{priced ? "Order Now" : p.inStock ? "Get a Quote" : "View Details"}<ArrowRight className="size-3.5" /></Link>
      </div>
    </article>
  );
}
export const Grid = ({ items }: { items: Card[] }) => <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">{items.map((p, i) => <ProductCard key={p.id} p={p} i={i} priority={i < 4} />)}</div>;
