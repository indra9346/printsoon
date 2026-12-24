import type { Metadata } from "next";
import { asc, desc, eq } from "drizzle-orm";
import { setReview } from "@/app/actions/admin";
import { ConfirmButton } from "@/components/admin";
import { Stars } from "@/components/product-card";
import { Star } from "lucide-react";
import { Empty, Head, Tabs, Tag } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { products, reviews } from "@/lib/schema";
export const metadata: Metadata = { title: "Reviews" };
export default async function Page({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  await requireAdmin();
  const show = (await searchParams).show ?? "";
  const all = await db.select({ r: reviews, product: products.name }).from(reviews).innerJoin(products, eq(products.id, reviews.productId)).orderBy(asc(reviews.approved), desc(reviews.id)).limit(200);
  const rows = all.filter(({ r }) => (show === "new" ? !r.approved : show === "live" ? r.approved : true)), fresh = all.filter(({ r }) => !r.approved).length;
  const B = "btn-line !min-h-9 !px-4 !py-1 !text-[13px]";
  return <div className="space-y-5"><Head icon={Star} title="Reviews">Reviews appear on the website only after you approve them.</Head>
    <Tabs at={show ? `/admin/reviews?show=${show}` : "/admin/reviews"} items={[["/admin/reviews", "All", all.length], ["/admin/reviews?show=new", "To approve", fresh], ["/admin/reviews?show=live", "On the website", all.length - fresh]]} />
    {rows.length ? <ul className="space-y-3">{rows.map(({ r, product }) => <li key={r.id} className="panel text-sm"><div className="flex flex-wrap items-center gap-3"><Stars value={r.rating} /><b className="text-base">{r.name}</b><span className="text-muted">{product}</span>{r.verified && <Tag tone="info">Verified buyer</Tag>}<span className="ml-auto"><Tag tone={r.approved ? "good" : "wait"}>{r.approved ? "On the website" : "Waiting"}</Tag></span></div><p className="my-3 max-w-[75ch] whitespace-pre-line leading-6">{r.body}</p><form action={setReview} className="flex flex-wrap gap-2"><input type="hidden" name="id" value={r.id} />{r.approved ? <button name="do" value="hide" className={B}>Hide</button> : <button name="do" value="approve" className="btn-navy !min-h-9 !bg-[#0f8a4f] !px-4 !py-1 !text-[13px]">Approve</button>}<ConfirmButton text="Delete this review permanently?" name="do" value="delete" className={`${B} !text-red-700`}>Delete</ConfirmButton></form></li>)}</ul> : <Empty>{show === "new" ? "No review is waiting." : "No reviews yet."}</Empty>}</div>;
}
