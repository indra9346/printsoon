import { productsBySlugs, searchProducts } from "@/lib/queries";
export const dynamic = "force-dynamic";
/** ?q= powers the search box; ?slugs= powers the wishlist page. */
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const slugs = p.get("slugs");
  return Response.json(slugs ? await productsBySlugs(slugs.split(",").slice(0, 60)) : await searchProducts(p.get("q") ?? "", 8));
}
