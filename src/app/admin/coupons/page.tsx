import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { saveCoupon } from "@/app/actions/admin";
import { AForm } from "@/components/admin";
import { Percent } from "lucide-react";
import { Head, Tag, Toggle } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { rupees } from "@/lib/format";
import { coupons } from "@/lib/schema";
type C = typeof coupons.$inferSelect;
function Form({ c }: { c?: C }) {
  const i = c?.id ?? 0;
  const F = ({ n, l, v, ...x }: { n: string; l: string; v?: string } & React.InputHTMLAttributes<HTMLInputElement>) => <div><label className="label" htmlFor={`${n}${i}`}>{l}</label><input id={`${n}${i}`} name={n} defaultValue={v} className="field" {...x} /></div>;
  const K = ({ n, l, v }: { n: string; l: string; v: boolean }) => <Toggle name={n} label={l} on={v} />;
  return <AForm action={saveCoupon} submit={c ? "Save" : "Create coupon"}><input type="hidden" name="id" value={i} /><div className="grid gap-4 sm:grid-cols-3"><F n="code" l="Code" v={c?.code} /><div><label className="label" htmlFor={`type${i}`}>Type</label><select id={`type${i}`} name="type" defaultValue={c?.type ?? "percent"} className="field"><option value="percent">Percent off</option><option value="fixed">Rupees off</option></select></div><F n="value" l="Amount" v={c ? String(c.type === "percent" ? c.value : c.value / 100) : ""} /><F n="minTotal" l="Minimum order (₹)" v={c?.minTotal ? String(c.minTotal / 100) : ""} /><F n="expires" l="Last day (optional)" type="date" v={c?.expires ?? ""} /></div><div className="flex flex-wrap gap-5"><K n="active" l="Active" v={c?.active ?? true} /><K n="firstOrderOnly" l="First order only" v={c?.firstOrderOnly ?? false} /><K n="showInBanner" l="Show at the top of the website" v={c?.showInBanner ?? false} /></div></AForm>;
}
export const metadata: Metadata = { title: "Coupons" };
export default async function Page() {
  await requireAdmin();
  const rows = await db.select().from(coupons).orderBy(desc(coupons.id));
  return <div className="space-y-5"><Head icon={Percent} title="Coupons">Codes customers type at checkout. One of them can be shown at the top of the website.</Head><section className="panel"><h2 className="mb-4 font-bold">New coupon</h2><Form key={rows.length} /></section>{rows.map((c) => <details key={c.id} className="panel"><summary className="font-bold"><span className="inline-flex flex-wrap items-center gap-3 align-middle"><span className="rounded-lg border-2 border-dashed border-(--edge) bg-(--tint) px-3 py-1 tracking-wide text-(--ink)">{c.code}</span><span className="font-medium">{c.type === "percent" ? `${c.value}%` : rupees(c.value)} off{c.minTotal > 0 && ` from ${rupees(c.minTotal)}`}</span><Tag tone={c.active ? "good" : "plain"}>{c.active ? "Active" : "Off"}</Tag>{c.showInBanner && <Tag tone="info">Shown at the top</Tag>}</span></summary><div className="mt-4"><Form c={c} /></div></details>)}</div>;
}
