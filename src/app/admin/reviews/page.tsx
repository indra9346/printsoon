import { asc, desc, eq } from "drizzle-orm";
import { setReview } from "@/app/actions/admin";
import { ConfirmButton } from "@/components/admin";
import { Stars } from "@/components/product-card";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { products, reviews } from "@/lib/schema";
export default async function Page() {
  await requireAdmin();
  const rows = await db.select({ r: reviews, product: products.name }).from(reviews).innerJoin(products, eq(products.id, reviews.productId)).orderBy(asc(reviews.approved), desc(reviews.id)).limit(200);
  return <div className="space-y-5"><h1 className="text-2xl font-bold">Reviews</h1><p className="text-sm text-muted">Reviews appear on the website only after you approve them.</p><ul className="space-y-3">{rows.map(({ r, product }) => <li key={r.id} className="panel text-sm"><div className="flex items-center gap-3"><Stars value={r.rating} /><b>{r.name}</b><span className="text-muted">{product}{r.verified && " · Verified buyer"}</span></div><p className="my-3 whitespace-pre-line leading-6">{r.body}</p><form action={setReview} className="flex gap-4 font-semibold"><input type="hidden" name="id" value={r.id} />{r.approved ? <button name="do" value="hide" className="underline">Hide</button> : <button name="do" value="approve" className="text-green-700 underline">Approve</button>}<ConfirmButton text="Delete this review permanently?" name="do" value="delete" className="text-red-700 underline">Delete</ConfirmButton></form></li>)}{!rows.length && <li className="panel text-muted">No reviews yet.</li>}</ul></div>;
}
