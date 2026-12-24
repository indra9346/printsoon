import { markPaid } from "@/lib/orders";
import { hookSecret, recordPayment, type RzpPayment } from "@/lib/razorpay";
import { hmacMatches } from "@/lib/security";
/** Razorpay calls this even if the customer closes the page after paying. */
export async function POST(req: Request) {
  const secret = await hookSecret();
  const body = await req.text();
  if (!hmacMatches(body, secret, req.headers.get("x-razorpay-signature") ?? "")) return new Response("Invalid signature", { status: 400 });
  const e = JSON.parse(body) as { event: string; payload?: { payment?: { entity?: RzpPayment } } };
  const pay = e.payload?.payment?.entity;
  if (pay) await recordPayment(pay);
  if ((e.event === "payment.captured" || e.event === "order.paid") && pay?.order_id) await markPaid(pay.order_id, pay.id);
  return Response.json({ ok: true });
}
