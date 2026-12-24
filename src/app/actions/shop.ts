"use server";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { currentUser } from "@/lib/auth";
import { cartKey, priceable, readCart, type Cart } from "@/lib/cart";
import { STATES } from "@/lib/config";
import { db } from "@/lib/db";
import { orderEmails, send, siteUrl } from "@/lib/mail";
import { applyCoupon, createOrder, emptyCart, markPaid, orderNumber, razorpayCreate, totals } from "@/lib/orders";
import { rzpKeys } from "@/lib/razorpay";
import { check } from "@/lib/pricing";
import { getSettings } from "@/lib/queries";
import { cartItems, files, messages, orderItems, orders, products, reviews } from "@/lib/schema";
import { allow, hmacMatches, token } from "@/lib/security";

type Fail = { error: string };
const BUSY: Fail = { error: "Too many attempts. Please wait a few minutes and try again." };
const phone = z.string().trim().transform((s) => s.replace(/[\s-]/g, "").replace(/^(\+?91|0)(?=\d{10}$)/, "")).pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number."));
const email = z.string().trim().toLowerCase().max(190).pipe(z.email("Enter a valid email address."));
const fileId = z.string().regex(/^[a-f0-9]{32}$/).nullish();
const first = (e: z.ZodError): Fail => ({ error: e.issues[0]?.message ?? "Please check the form." });

const line = z.object({
  productId: z.number().int(), attrs: z.record(z.string().max(100), z.string().max(255)), sizes: z.record(z.string().max(10), z.number().int().min(0).max(10000)).nullable(),
  qty: z.number().int().min(1).max(10000), fileId, voiceId: fileId, note: z.string().trim().max(1000).nullish(),
});
export async function addToCart(input: z.input<typeof line>): Promise<Cart | Fail> {
  const v = line.safeParse(input);
  if (!v.success) return { error: "Please check your options and try again." };
  const d = v.data;
  const p = (await priceable([d.productId])).get(d.productId);
  if (!p) return { error: "This product is no longer available." };
  const problem = check(p, d.attrs, d.qty, d.sizes);
  if (problem) return { error: problem };
  const ids = [d.fileId, d.voiceId].filter((x): x is string => !!x);
  if (ids.length && (await db.select({ id: files.id }).from(files).where(inArray(files.id, ids))).length !== new Set(ids).size) return { error: "Please upload your file again." };
  const key = (await cartKey(true))!;
  if ((await readCart(key)).count >= 50) return { error: "Your cart is full." };
  const sizes = p.sizeOption && d.sizes ? Object.fromEntries(Object.entries(d.sizes).filter(([, n]) => n > 0)) : null;
  await db.insert(cartItems).values({ cart: key, productId: d.productId, attrs: d.attrs, sizes, qty: d.qty, fileId: d.fileId, voiceId: d.voiceId, note: d.note || null });
  return readCart(key);
}
export async function setQty(id: number, qty: number): Promise<Cart | Fail> {
  const key = await cartKey();
  if (!key || !Number.isInteger(id) || !Number.isInteger(qty)) return { error: "Please refresh and try again." };
  const mine = and(eq(cartItems.id, id), eq(cartItems.cart, key));
  if (qty <= 0) {
    await db.delete(cartItems).where(mine);
    return readCart(key);
  }
  const [item] = await db.select().from(cartItems).where(mine);
  const p = item && (await priceable([item.productId])).get(item.productId);
  if (!p) return readCart(key);
  const problem = check(p, item.attrs, qty, item.sizes);
  if (problem) return { error: problem };
  await db.update(cartItems).set({ qty }).where(mine);
  return readCart(key);
}

export async function priceCheckout(code: string, state: string, mail: string) {
  if (code && !(await allow("coupon", 30, 10))) return BUSY;
  const [cart, s] = [await readCart(await cartKey()), await getSettings()];
  let discount = 0, applied: string | null = null, error: string | undefined;
  if (code) {
    const r = await applyCoupon(code.slice(0, 40), cart.subtotal, z.email().safeParse(mail).success ? mail : undefined);
    if ("error" in r) error = r.error;
    else [discount, applied] = [r.discount, r.code];
  }
  return { ...totals(s, cart.subtotal, discount, state), coupon: applied, couponError: error };
}

const checkout = z.object({
  email, name: z.string().trim().min(2, "Enter your full name.").max(120), phone, line1: z.string().trim().min(5, "Enter your address.").max(200), line2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2, "Enter your city.").max(80), state: z.enum(STATES as [string, ...string[]], "Choose your state."), pincode: z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a valid 6-digit PIN code."),
  gstin: z.string().trim().toUpperCase().regex(/^(\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d])?$/, "Enter a valid GSTIN or leave it empty.").optional(), note: z.string().trim().max(1000).optional(),
  coupon: z.string().max(40).optional(), method: z.enum(["razorpay", "manual"]), total: z.number().int(),
});
export type PlaceResult = Fail | { url: string } | { razorpay: { key: string; order: string; amount: number; name: string; email: string; phone: string }; url: string };
export async function placeOrder(input: z.input<typeof checkout>): Promise<PlaceResult> {
  const v = checkout.safeParse(input);
  if (!v.success) return first(v.error);
  if (!(await allow("order", 15, 30))) return BUSY;
  const d = v.data;
  const [key, s, user] = [await cartKey(), await getSettings(), await currentUser()];
  const keys = d.method === "razorpay" ? await rzpKeys() : null;
  if (d.method === "razorpay" ? !keys : !s.payLater) return { error: "This payment method is not available." };
  const cart = await readCart(key);
  if (!key || !cart.lines.length) return { error: "Your cart is empty." };
  if (cart.problem) return { error: "One of your cart items needs attention. Please review your cart." };
  let discount = 0, coupon: string | null = null;
  if (d.coupon) {
    const r = await applyCoupon(d.coupon, cart.subtotal, d.email);
    if ("error" in r) return r;
    [discount, coupon] = [r.discount, r.code];
  }
  const t = totals(s, cart.subtotal, discount, d.state);
  if (t.total !== d.total) return { error: "Prices changed while you were checking out. Please review the new total and try again." };
  const number = orderNumber(), tk = token();
  let razorpayOrder: string | undefined;
  if (d.method === "razorpay") {
    razorpayOrder = (await razorpayCreate(t.total, number)) ?? undefined;
    if (!razorpayOrder) return { error: "Online payment is not responding. Please try again in a minute." };
  }
  const address = { name: d.name, phone: d.phone, line1: d.line1, line2: d.line2 || undefined, city: d.city, state: d.state, pincode: d.pincode, gstin: d.gstin || undefined };
  const o = await createOrder({ cart, email: d.email, address, userId: user?.id ?? null, coupon, discount, method: d.method, note: d.note || null, token: tk, razorpayOrder, number });
  const url = `/order/${o.token}`;
  if (razorpayOrder) return { razorpay: { key: keys!.id, order: razorpayOrder, amount: o.total, name: d.name, email: d.email, phone: d.phone }, url };
  await emptyCart(key);
  await orderEmails(o, s.email);
  return { url };
}
export async function confirmRazorpay(order: string, payment: string, signature: string): Promise<Fail | { ok: true }> {
  if (![order, payment, signature].every((x) => typeof x === "string" && x.length < 200)) return { error: "Payment could not be verified." };
  const keys = await rzpKeys();
  if (!keys || !hmacMatches(`${order}|${payment}`, keys.secret, signature)) return { error: "Payment could not be verified. If money was deducted, please contact us with your order number." };
  await markPaid(order, payment);
  const key = await cartKey();
  if (key) await emptyCart(key);
  return { ok: true };
}

export async function trackOrder(_: unknown, f: FormData): Promise<Fail | { url: string }> {
  if (!(await allow("track", 20, 15))) return BUSY;
  const v = z.object({ number: z.string().trim().toUpperCase().max(20), email }).safeParse(Object.fromEntries(f));
  if (!v.success) return first(v.error);
  const [o] = await db.select({ token: orders.token }).from(orders).where(and(eq(orders.number, v.data.number), eq(orders.email, v.data.email)));
  return o ? { url: `/order/${o.token}` } : { error: "We could not find that order. Check the order number and the email you used." };
}

export type FormState = { error?: string; ok?: string } | null;
export async function sendMessage(_: FormState, f: FormData): Promise<FormState> {
  if (f.get("website")) return { ok: "Thank you. We will get back to you soon." }; // hidden field only bots fill in
  if (!(await allow("message", 8, 30))) return BUSY;
  const v = z.object({
    kind: z.enum(["contact", "quote"]), name: z.string().trim().min(2, "Enter your name.").max(120), email, phone: z.union([z.literal(""), phone]).optional(),
    product: z.string().trim().max(255).optional(), body: z.string().trim().min(5, "Tell us a little more.").max(3000), fileId: z.union([z.literal(""), z.string().regex(/^[a-f0-9]{32}$/)]).optional(),
  }).safeParse(Object.fromEntries(f));
  if (!v.success) return first(v.error);
  const d = v.data;
  await db.insert(messages).values({ ...d, phone: d.phone || null, product: d.product || null, fileId: d.fileId || null });
  await send((await getSettings()).email, d.kind === "quote" ? `Quote request: ${d.product || "general"}` : `Message from ${d.name}`, [`${d.name} · ${d.email} · ${d.phone || "no phone"}`, d.body], { label: "Open in admin", url: `${siteUrl()}/admin/messages` });
  return { ok: d.kind === "quote" ? "Quote request sent. Our team will contact you soon." : "Message sent. We will get back to you soon." };
}

export async function addReview(_: FormState, f: FormData): Promise<FormState> {
  if (f.get("website")) return { ok: "Thank you." };
  if (!(await allow("review", 5, 60))) return BUSY;
  const v = z.object({ productId: z.coerce.number().int(), name: z.string().trim().min(2, "Enter your name.").max(80), rating: z.coerce.number().int().min(1, "Choose a star rating.").max(5), body: z.string().trim().min(5, "Write a few words about the product.").max(2000) }).safeParse(Object.fromEntries(f));
  if (!v.success) return first(v.error);
  const d = v.data;
  if (/https?:|\[url|<a\s/i.test(d.body)) return { error: "Please remove links from your review." };
  const [p] = await db.select({ id: products.id }).from(products).where(eq(products.id, d.productId));
  if (!p) return { error: "Product not found." };
  const user = await currentUser();
  const bought = user ? await db.select({ id: orderItems.id }).from(orderItems).innerJoin(orders, eq(orders.id, orderItems.orderId)).where(and(eq(orders.userId, user.id), eq(orderItems.productId, d.productId), eq(orders.status, "delivered"))).limit(1) : [];
  await db.insert(reviews).values({ ...d, verified: bought.length > 0 });
  return { ok: "Thank you! Your review will appear once our team approves it." };
}
