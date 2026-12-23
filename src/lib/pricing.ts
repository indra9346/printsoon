// Price rules shared by the product page and the server. The server always recalculates; browser totals are never trusted.
import type { Attrs, Option, Sizes } from "./schema";

export type Variation = { attrs: Attrs; price: number; regular: number };
export type Priceable = {
  mode: "variant" | "flat" | "quote";
  price: number | null;
  regular: number | null;
  minQty: number;
  inStock: boolean;
  sizeOption: string | null;
  options: Option[];
  variations: Variation[];
};
export type Quote = { unit: number; regular: number; pieces: number };

export const MAX_QTY = 10000;
export const isQuantity = (name: string) => /^(quan|qty)/i.test(name);
export const quantityOption = (p: Pick<Priceable, "mode" | "options">) => (p.mode === "variant" ? p.options.find((o) => isQuantity(o.name)) : undefined);
/** "100" → 100, "10kit" → 10. */
export const packSize = (v: string | undefined) => (v && /^\d+/.test(v) ? parseInt(v, 10) : 1);

/** Best price for the chosen options. The most specific match wins; WordPress order breaks ties. */
export function match(p: Priceable, attrs: Attrs): Variation | null {
  let best: Variation | null = null;
  let score = -1;
  for (const v of p.variations) {
    const keys = Object.keys(v.attrs).filter((k) => k !== p.sizeOption);
    if (keys.length > score && keys.every((k) => v.attrs[k] === attrs[k])) {
      best = v;
      score = keys.length;
    }
  }
  return best;
}

/** unit = price of one pack (or one piece for flat products). Null means "Request a quote". */
export function quote(p: Priceable, attrs: Attrs): Quote | null {
  if (p.mode === "quote" || !p.inStock) return null;
  if (p.mode === "flat") return p.price ? { unit: p.price, regular: p.regular ?? p.price, pieces: 1 } : null;
  const v = match(p, attrs);
  if (!v || v.price <= 0) return null;
  const q = quantityOption(p);
  return { unit: v.price, regular: v.regular, pieces: q ? packSize(attrs[q.name]) : 1 };
}

/** Checks a selection. Returns an error for the customer, or null when it can be ordered. */
export function check(p: Priceable, attrs: Attrs, qty: number, sizes: Sizes | null): string | null {
  if (!p.inStock) return "This product is out of stock.";
  for (const o of p.options) {
    if (o.name === p.sizeOption) continue;
    if (!o.values.includes(attrs[o.name])) return `Please choose ${o.name.toLowerCase()}.`;
  }
  for (const k of Object.keys(attrs)) if (!p.options.some((o) => o.name === k)) return "Please check your options and try again.";
  const min = p.mode === "flat" ? p.minQty : 1;
  if (!Number.isInteger(qty) || qty < min || qty > MAX_QTY) return `Quantity must be between ${min} and ${MAX_QTY}.`;
  const price = quote(p, attrs);
  if (!price) return "This combination needs a quote. Please request one.";
  if (p.sizeOption) {
    const allowed = p.options.find((o) => o.name === p.sizeOption)!.values;
    const entries = Object.entries(sizes ?? {});
    if (entries.some(([s, n]) => !allowed.includes(s) || !Number.isInteger(n) || n < 0)) return "Please check your sizes and try again.";
    const need = qty * price.pieces;
    const got = entries.reduce((a, [, n]) => a + n, 0);
    if (got !== need) return `Choose sizes for ${need} pieces (${got} chosen).`;
  }
  return null;
}
