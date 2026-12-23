import "server-only";
import { and, asc, eq, inArray } from "drizzle-orm";
import { cookies } from "next/headers";
import { cookieOptions } from "./auth";
import { db } from "./db";
import { check, quote, type Priceable } from "./pricing";
import { cartItems, files, products, variations, type Attrs, type Sizes } from "./schema";
import { sha, token } from "./security";

const NAME = "ps_cart";
export type CartLine = {
  id: number; productId: number; name: string; slug: string; image: string | null; attrs: Attrs; sizes: Sizes | null; qty: number; pieces: number;
  unit: number; total: number; fileId: string | null; fileName: string | null; voiceId: string | null; note: string | null; problem: string | null; fixedQty: boolean; minQty: number;
};
export type Cart = { lines: CartLine[]; subtotal: number; count: number; problem: boolean };

/** The cookie holds a random key; the database only keeps its hash. */
export async function cartKey(create = false) {
  const jar = await cookies();
  let t = jar.get(NAME)?.value;
  if (!t && create) {
    t = token();
    jar.set(NAME, t, { ...cookieOptions, maxAge: 60 * 86400 });
  }
  return t ? sha(t) : null;
}

export async function priceable(ids: number[]) {
  const map = new Map<number, Priceable & typeof products.$inferSelect>();
  if (!ids.length) return map;
  const [ps, vs] = await Promise.all([
    db.select().from(products).where(and(inArray(products.id, ids), eq(products.published, true))),
    db.select().from(variations).where(inArray(variations.productId, ids)).orderBy(asc(variations.id)),
  ]);
  for (const p of ps) map.set(p.id, { ...p, variations: vs.filter((v) => v.productId === p.id) });
  return map;
}

export async function readCart(key: string | null): Promise<Cart> {
  if (!key) return { lines: [], subtotal: 0, count: 0, problem: false };
  const rows = await db.select({ item: cartItems, fileName: files.name }).from(cartItems).leftJoin(files, eq(files.id, cartItems.fileId)).where(eq(cartItems.cart, key)).orderBy(asc(cartItems.id));
  const ps = await priceable([...new Set(rows.map((r) => r.item.productId))]);
  const lines = rows.map(({ item, fileName }): CartLine => {
    const p = ps.get(item.productId);
    const q = p && quote(p, item.attrs);
    const unit = q?.unit ?? 0;
    return {
      id: item.id, productId: item.productId, name: p?.name ?? "Unavailable product", slug: p?.slug ?? "", image: p?.images[0] ?? null, attrs: item.attrs, sizes: item.sizes, qty: item.qty,
      pieces: item.qty * (q?.pieces ?? 1), unit, total: unit * item.qty, fileId: item.fileId, fileName, voiceId: item.voiceId, note: item.note,
      problem: p ? check(p, item.attrs, item.qty, item.sizes) : "This product is no longer available.",
      fixedQty: !!p?.sizeOption, minQty: p?.mode === "flat" ? p.minQty : 1,
    };
  });
  return { lines, subtotal: lines.reduce((a, l) => a + l.total, 0), count: lines.length, problem: lines.some((l) => l.problem) };
}
