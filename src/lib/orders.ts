import "server-only";
import { randomInt } from "node:crypto";
import { and, desc, eq, ne, sql } from "drizzle-orm";
import type { Cart } from "./cart";
import { shippingFor, type Settings } from "./config";
import { db } from "./db";
import { orderEmails } from "./mail";
import { getSettings } from "./queries";
import { razorpay, razorpayReady, recordPayment, type RzpPayment } from "./razorpay";
import { orderChanged } from "./wp-push";
import { cartItems, coupons, orderItems, orders, type Address } from "./schema";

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

/**
 * Asks Razorpay about unpaid online orders, for when its message never arrived and the customer closed the page.
 * With an id only that order is checked, otherwise every order of the last 5 days.
 */
export async function checkPayments(id?: number) {
  if (!(await razorpayReady())) return;
  const open = await db.select({ order: orders.razorpayOrder }).from(orders).where(and(eq(orders.paid, false), eq(orders.method, "razorpay"), sql`${orders.razorpayOrder} is not null and ${orders.createdAt} > now() - interval 5 day`, id ? eq(orders.id, id) : undefined)).orderBy(desc(orders.id)).limit(50);
  for (const { order } of open) {
    const r = await razorpay(`orders/${order}/payments`);
    if (!r.ok) { console.error("Razorpay payment check failed:", r.status); return; }
    const { items } = (await r.json()) as { items: RzpPayment[] };
    for (const p of items) await recordPayment({ ...p, order_id: order });
    const paid = items.find((p) => p.status === "captured");
    if (paid) await markPaid(order!, paid.id);
  }
}

/** Reads the last 90 days from Razorpay, so late payments and refunds made in its dashboard show here too. */
export async function refreshPayments(days = 90): Promise<{ error: string } | { seen: number }> {
  if (!(await razorpayReady())) return { error: "Razorpay is not connected." };
  const from = Math.floor(Date.now() / 1000) - days * 86400;
  let seen = 0;
  for (let page = 0; page < 20; page++) {
    const r = await razorpay(`payments?from=${from}&count=100&skip=${page * 100}`).catch(() => null);
    if (!r?.ok) return { error: "Razorpay did not answer. Please try again in a minute." };
    const { items } = (await r.json()) as { items: RzpPayment[] };
    for (const p of items) {
      await recordPayment(p);
      if (p.status === "captured" && p.order_id && (await markPaid(p.order_id, p.id))) seen++;
    }
    if (items.length < 100) break;
  }
  return { seen };
}

export async function razorpayCreate(amount: number, receipt: string) {
  // Collect the money at once, whatever the account's own setting is. Money that is only held goes back to the customer.
  const r = await razorpay("orders", { amount, currency: "INR", receipt, payment: { capture: "automatic", capture_options: { automatic_expiry_period: 7200, manual_expiry_period: 7200, refund_speed: "normal" } } });
  if (!r.ok) {
    console.error("Razorpay order failed:", r.status);
    return null;
  }
  return ((await r.json()) as { id: string }).id;
}
