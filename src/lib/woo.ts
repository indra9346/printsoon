// Turns a WooCommerce product into this shop's format. No database or server code here, so tests can run it on its own.
import { createHash } from "node:crypto";
import sanitizeHtml from "sanitize-html";
import type { Attrs, Option } from "./schema.ts";

type Prices = { price: string; regular_price: string; currency_minor_unit?: number };
export type WooProduct = {
  id: number; name: string; slug: string; type: string; short_description: string; description: string; is_in_stock: boolean; prices: Prices;
  images: { src: string }[]; categories: { id: number }[];
  attributes: { name: string; has_variations: boolean; terms: { name: string; slug: string }[] }[];
  variations: { id: number; attributes: { name: string; value: string | null }[] }[];
};
export type WooVariation = { id: number; is_in_stock: boolean; prices: Prices };
export type WooCategory = { id: number; name: string; slug: string; parent: number };
export type Converted = {
  wpId: number; name: string; slug: string; short: string; description: string; mode: "variant" | "flat" | "quote"; price: number | null; regular: number | null; 
  sizeOption: string | null; options: Option[]; inStock: boolean; imageUrls: string[]; categories: number[]; variations: { wpId: number; attrs: Attrs; price: number; regular: number }[];
};

const ENT: Record<string, string> = { amp: "&", quot: '"', nbsp: " ", lt: "<", gt: ">", apos: "'" };
export const dec = (s: string) => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&(amp|quot|nbsp|lt|gt|apos);/g, (_, n) => ENT[n]).replace(/[“”]/g, '"').replace(/\u00a0/g, " ").trim();
/** Keeps simple formatting only. Links to the old site become links inside this one. */
export const cleanHtml = (h: string) =>
  sanitizeHtml(h.replace(/https?:\/\/([\w-]+\.)?printsoon\.in\//g, "/"), {
    allowedTags: ["p", "h2", "h3", "h4", "ul", "ol", "li", "strong", "em", "b", "i", "br", "table", "thead", "tbody", "tr", "td", "th", "a", "blockquote"],
    allowedAttributes: { a: ["href"] }, exclusiveFilter: (f) => ["p", "li", "h2", "h3", "h4", "strong", "ul"].includes(f.tag) && !f.text.trim(),
  }).replace(/\s*\n\s*/g, "\n").trim();
/** Paise, whatever number of decimals WooCommerce is set to. */
const paise = (v: string, p: Prices) => Math.round(Number(v || 0) * 10 ** (2 - (p.currency_minor_unit ?? 2))) || 0;
const SIZES = /^(xs|s|m|l|xl|xxl|xxxl|2xl|3xl|4xl|5xl)$/i;
const isQ = (n: string) => /^(quan|qty)/i.test(n);

export function convert(p: WooProduct, find: (id: number) => WooVariation | undefined): Converted {
  const opts = p.attributes.filter((a) => a.has_variations && a.terms.length).map((a) => ({ raw: a.name, name: dec(a.name).replace(/:$/, "").trim(), values: [...new Set(a.terms.map((t) => dec(t.name)))], slugs: new Map(a.terms.map((t) => [t.slug, dec(t.name)])) }));
  const all = p.variations.map((q) => {
    const v = find(q.id);
    if (!v) throw new Error(`WordPress did not send price ${q.id} of ${dec(p.name)}`);
    const attrs: Attrs = {};
    for (const a of q.attributes) {
      const o = opts.find((o) => o.raw === a.name);
      if (o && a.value) attrs[o.name] = o.slugs.get(a.value) ?? dec(a.value);
    }
    const price = paise(v.prices.price, v.prices);
    return { wpId: q.id, attrs, price, regular: Math.max(price, paise(v.prices.regular_price, v.prices)), ok: v.is_in_stock };
  });
  const inStock = !all.length ? p.is_in_stock : all.some((v) => v.ok && v.price) || !all.some((v) => v.price);
  const variations = all.filter((v) => v.price && (v.ok || !inStock)).map(({ wpId, attrs, price, regular }) => ({ wpId, attrs, price, regular }));
  const simple = !variations.length && p.type === "simple" ? paise(p.prices.price, p.prices) : 0;
  const mode = variations.length ? "variant" : simple ? "flat" : "quote";
  const options = [...opts.filter((o) => !isQ(o.name)), ...opts.filter((o) => isQ(o.name))].map(({ name, values }) => ({ name, values }));

  // Customers may split an order across sizes only when every size is sold at the same price in every combination.
  let sizeOption: string | null = null;
  const so = options.find((o) => /size/i.test(o.name) && !/print/i.test(o.name) && o.values.length > 1 && o.values.every((v) => SIZES.test(v)));
  if (so) {
    const g = new Map<string, { price: number; sizes: Set<string | undefined>; same: boolean }>();
    for (const v of variations) {
      const k = JSON.stringify(Object.entries(v.attrs).filter(([n]) => n !== so.name));
      const x = g.get(k) ?? { price: v.price, sizes: new Set(), same: true };
      x.sizes.add(v.attrs[so.name]);
      if (x.price !== v.price) x.same = false;
      g.set(k, x);
    }
    if ([...g.values()].every((x) => x.same && (x.sizes.has(undefined) || so.values.every((s) => x.sizes.has(s))))) sizeOption = so.name;
  }
  const low = [...variations].sort((a, b) => a.price - b.price)[0];
  return {
    wpId: p.id, name: dec(p.name), slug: p.slug, short: cleanHtml(p.short_description), description: cleanHtml(p.description), mode,
    price: low?.price ?? (simple || null), regular: low?.regular ?? (simple ? Math.max(simple, paise(p.prices.regular_price, p.prices)) : null),
    sizeOption, options, inStock, imageUrls: [...new Set(p.images.map((x) => x.src))], categories: p.categories.map((c) => c.id), variations,
  };
}
/** Fingerprint of everything taken from WordPress. The host is left out, so moving WordPress to another address is not a change. */
export const fingerprint = (c: Converted) => createHash("sha256").update(JSON.stringify({ ...c, imageUrls: c.imageUrls.map(uploadPath) })).digest("hex");
export const uploadPath = (u: string) => u.split("/uploads/")[1] ?? u;
/** Name the first import gave each picture in public/media. */
export const mediaName = (u: string) => `${uploadPath(u).replace(/\//g, "_").replace(/\.[a-z]+$/i, "").toLowerCase().replace(/[^a-z0-9_-]+/g, "-")}.webp`;
