import "server-only";
import { randomInt } from "node:crypto";
import { and, eq, ne, sql } from "drizzle-orm";
import type { Cart } from "./cart";
import { shippingFor, type Settings } from "./config";
import { db } from "./db";
import { orderEmails } from "./mail";
import { getSettings } from "./queries";
import { orderChanged } from "./wp-push";
import { cartItems, coupons, orderItems, orders, type Address } from "./schema";

export const razorpayReady = () => !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

export async function applyCoupon(code: string, subtotal: number, email?: string): Promise<{ code: string; discount: number } | { error: string }> {
  const [c] = await db.select().from(coupons).where(and(eq(coupons.code, code.trim().toUpperCase()), eq(coupons.active, true), sql`(${coupons.expires} is null or ${coupons.expires} >= curdate())`));
  if (!c) return { error: "This coupon code is not valid." };
  if (subtotal < c.minTotal) return { error: `This coupon needs a minimum order of ₹${(c.minTotal / 100).toLocaleString("en-IN")}.` };
  if (c.firstOrderOnly && email) {
    const [o] = await db.select({ id: orders.id }).from(orders).where(and(eq(orders.email, email.toLowerCase()), ne(orders.status, "cancelled"))).limit(1);
    if (o) return { error: "This coupon is only for your first order." };
  }
  // Whole rupees, never more than the order itself.
  const raw = c.type === "percent" ? Math.floor((subtotal * c.value) / 10000) * 100 : c.value;
  return { code: c.code, discount: Math.min(raw, subtotal) };
}

export function totals(s: Settings, subtotal: number, discount: number, state: string) {
  const shipping = shippingFor(s, subtotal - discount, state);
  return { subtotal, discount, shipping, total: subtotal - discount + shipping };
}

export async function createOrder(i: {
  cart: Cart; email: string; address: Address; userId: number | null; coupon: string | null; discount: number; method: "razorpay" | "manual"; note: string | null; token: string; razorpayOrder?: string; number: string;
}) {
  const s = await getSettings();
  const t = totals(s, i.cart.subtotal, i.discount, i.address.state);
  const made = await db.transaction(async (tx) => {
    const [{ insertId }] = await tx.insert(orders).values({
      number: i.number, token: i.token, userId: i.userId, email: i.email.toLowerCase(), phone: i.address.phone, address: i.address, ...t, coupon: i.coupon, method: i.method, note: i.note, razorpayOrder: i.razorpayOrder,
    });
    await tx.insert(orderItems).values(i.cart.lines.map((l) => ({ orderId: insertId, productId: l.productId, name: l.name, image: l.image, attrs: l.attrs, sizes: l.sizes, qty: l.qty, unit: l.unit, total: l.total, fileId: l.fileId, voiceId: l.voiceId, note: l.note })));
    const [o] = await tx.select().from(orders).where(eq(orders.id, insertId));
    return o;
  });
  await orderChanged(made.id);
  return made;
}
export const emptyCart = (key: string) => db.delete(cartItems).where(eq(cartItems.cart, key));
export const orderNumber = () => `PS${new Date().toISOString().slice(2, 10).replace(/-/g, "")}${randomInt(1000, 10000)}`;

/** Marks an order paid once, however many times Razorpay tells us. */
export async function markPaid(razorpayOrder: string, payment: string) {
  const [r] = await db.update(orders).set({ paid: true, status: "confirmed", razorpayPayment: payment }).where(and(eq(orders.razorpayOrder, razorpayOrder), eq(orders.paid, false)));
  const [o] = await db.select().from(orders).where(eq(orders.razorpayOrder, razorpayOrder));
  if (o && r.affectedRows) {
    await orderChanged(o.id);
    await orderEmails(o, (await getSettings()).email);
  }
  return o ?? null;
}

export async function razorpayCreate(amount: number, receipt: string) {
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
  const r = await fetch("https://api.razorpay.com/v1/orders", { method: "POST", headers: { authorization: `Basic ${auth}`, "content-type": "application/json" }, body: JSON.stringify({ amount, currency: "INR", receipt }), signal: AbortSignal.timeout(15000) });
  if (!r.ok) {
    console.error("Razorpay order failed:", r.status);
    return null;
  }
  return ((await r.json()) as { id: string }).id;
}
