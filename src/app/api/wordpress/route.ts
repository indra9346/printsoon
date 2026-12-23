import { createHmac, timingSafeEqual } from "node:crypto";
import { queueProduct, webhookSecret, wpUrl } from "@/lib/sync";
/** WooCommerce calls this when a product is created, changed, deleted or restored. Only the product number is used; the details are read back from WordPress. */
export async function POST(req: Request) {
  if (!wpUrl()) return new Response("Not connected", { status: 404 });
  const body = await req.text();
  if (body.length > 5_000_000) return new Response("Too large", { status: 413 });
  const want = createHmac("sha256", await webhookSecret()).update(body).digest();
  const got = Buffer.from(req.headers.get("x-wc-webhook-signature") ?? "", "base64");
  if (want.length !== got.length || !timingSafeEqual(want, got)) {
    // WooCommerce's first test message has no product and may be unsigned. It needs a plain "ok" and changes nothing.
    return /^webhook_id=\d+$/.test(body) ? Response.json({ ok: true }) : new Response("Invalid signature", { status: 401 });
  }
  let id = 0;
  try { const p = JSON.parse(body) as { id?: number; parent_id?: number; type?: string }; id = Number((p.type === "variation" && p.parent_id) || p.id); } catch { /* test message */ }
  if (/^product\./.test(req.headers.get("x-wc-webhook-topic") ?? "") && Number.isInteger(id) && id > 0) queueProduct(id);
  return Response.json({ ok: true });
}
