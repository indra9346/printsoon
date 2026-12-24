import "server-only";
import { eq, or } from "drizzle-orm";
import { db } from "./db";
import { orders, payments } from "./schema";
import { token } from "./security";
import { openVault, toVault } from "./vault";

/** The server settings win. Otherwise the keys the owner typed in Admin > Payments are used. */
export type RzpKeys = { id: string; secret: string; from: "server" | "admin" };
export async function rzpKeys(): Promise<RzpKeys | null> {
  const { RAZORPAY_KEY_ID: id, RAZORPAY_KEY_SECRET: secret } = process.env;
  if (id && secret) return { id, secret, from: "server" };
  const k = await openVault<{ id: string; secret: string }>("rzp_keys");
  return k && { ...k, from: "admin" };
}
export const razorpayReady = async () => !!(await rzpKeys());
/** Razorpay signs its messages with this. Made here once, then pasted into the Razorpay dashboard. */
export async function hookSecret(): Promise<string> {
  if (process.env.RAZORPAY_WEBHOOK_SECRET) return process.env.RAZORPAY_WEBHOOK_SECRET;
  const have = await openVault<string>("rzp_hook");
  if (have) return have;
  const made = token().slice(0, 40);
  await toVault("rzp_hook", made);
  return made;
}
export async function razorpay(path: string, body?: object, keys?: { id: string; secret: string }) {
  const k = keys ?? (await rzpKeys());
  if (!k) throw new Error("Razorpay is not connected.");
  return fetch(`https://api.razorpay.com/v1/${path}`, {
    method: body ? "POST" : "GET", body: body && JSON.stringify(body), cache: "no-store", signal: AbortSignal.timeout(body ? 15000 : 8000),
    headers: { authorization: `Basic ${Buffer.from(`${k.id}:${k.secret}`).toString("base64")}`, "content-type": "application/json" },
  });
}

export type RzpPayment = {
  id: string; order_id?: string | null; status: string; amount?: number; method?: string; vpa?: string | null; bank?: string | null; wallet?: string | null; card?: { network?: string; last4?: string } | null;
  fee?: number | null; amount_refunded?: number | null; error_description?: string | null; created_at?: number;
};
const RANK: Record<string, number> = { created: 0, failed: 1, authorized: 2, captured: 3, refunded: 4 };
/** Keeps one line per payment attempt. Messages can arrive twice or in the wrong order, so a payment never moves backwards. */
export async function recordPayment(p: RzpPayment) {
  if (!p.id || !(p.status in RANK)) return;
  const [o] = await db.select({ id: orders.id, total: orders.total }).from(orders).where(or(p.order_id ? eq(orders.razorpayOrder, p.order_id) : undefined, eq(orders.razorpayPayment, p.id)));
  if (!o) return; // Orders copied from the WordPress shop are found by their payment number. The same Razorpay account can also serve other websites.
  const [was] = await db.select().from(payments).where(eq(payments.id, p.id));
  const older = was && RANK[was.status] > RANK[p.status];
  const detail = p.vpa || (p.card?.last4 ? `${p.card.network ?? "Card"} ending ${p.card.last4}` : "") || p.bank || p.wallet || was?.detail || "";
  const row = {
    orderId: o.id, status: older ? was.status : p.status, method: p.method || was?.method || "", detail: detail.slice(0, 190), amount: p.amount ?? was?.amount ?? o.total, fee: p.fee ?? was?.fee ?? null,
    refunded: Math.max(p.amount_refunded ?? 0, was?.refunded ?? 0), error: older ? was.error : p.status === "failed" ? (p.error_description ?? "").slice(0, 255) || null : null,
  };
  await db.insert(payments).values({ id: p.id, ...row, createdAt: p.created_at ? new Date(p.created_at * 1000) : new Date() }).onDuplicateKeyUpdate({ set: row });
}
/** Reads one payment, used for an order that was paid in the WordPress shop. */
export async function lookUp(id: string) {
  if (!(await razorpayReady())) return;
  const r = await razorpay(`payments/${id}`).catch(() => null);
  if (r?.ok) await recordPayment((await r.json()) as RzpPayment);
}
