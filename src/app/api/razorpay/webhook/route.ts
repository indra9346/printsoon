import { markPaid } from "@/lib/orders";
import { hmacMatches } from "@/lib/security";
/** Razorpay calls this even if the customer closes the page after paying. */
export async function POST(req: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const body = await req.text();
  if (!secret || !hmacMatches(body, secret, req.headers.get("x-razorpay-signature") ?? "")) return new Response("Invalid signature", { status: 400 });
  const e = JSON.parse(body) as { event: string; payload?: { payment?: { entity?: { id: string; order_id?: string } } } };
  const pay = e.payload?.payment?.entity;
  if ((e.event === "payment.captured" || e.event === "order.paid") && pay?.order_id) await markPaid(pay.order_id, pay.id);
  return Response.json({ ok: true });
}
