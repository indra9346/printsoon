import { cartKey, readCart } from "@/lib/cart";
export const dynamic = "force-dynamic";
export async function GET() {
  return Response.json(await readCart(await cartKey()), { headers: { "cache-control": "no-store" } });
}
