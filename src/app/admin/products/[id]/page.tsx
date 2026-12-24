import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { saveProduct } from "@/app/actions/admin";
import { AForm, ImagePicker, PriceTable } from "@/components/admin";
import { PullButton, RunButton } from "@/components/wordpress";
import { ExternalLink, Package } from "lucide-react";
import { Editor } from "@/components/admin-editor";
import { Head, Tag, Toggle } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { categories, productCategories, products, variations } from "@/lib/schema";
import { wpUrl } from "@/lib/sync";
import { canWrite } from "@/lib/wp-push";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const raw = (await params).id, id = raw === "new" ? 0 : Number(raw);
  const [p] = id ? await db.select().from(products).where(eq(products.id, id || -1)) : [];
  if (raw !== "new" && !p) notFound();
  const both = await canWrite();
  const [cats, mine, rows] = await Promise.all([db.select().from(categories).orderBy(asc(categories.name)), db.select().from(productCategories).where(eq(productCategories.productId, id)), db.select().from(variations).where(eq(variations.productId, id)).orderBy(asc(variations.id))]);
  const rs = (n?: number | null) => (n ? String(n / 100) : "");
  const T = ({ n, l, v, h, area, ...x }: { n: string; l: string; v?: string | number | null; h?: string; area?: number } & Record<string, unknown>) => <div><label className="label" htmlFor={n}>{l}</label>{area ? <textarea id={n} name={n} rows={area} defaultValue={v ?? ""} className="field" /> : <input id={n} name={n} defaultValue={v ?? ""} className="field" {...x} />}{h && <p className="mt-1 text-xs text-muted">{h}</p>}</div>;
  const C = ({ n, l, v }: { n: string; l: string; v: boolean }) => <Toggle name={n} label={l} on={v} />;
  return <div className="space-y-6"><Head icon={Package} title={p?.name ?? "New product"} action={p && <><Tag tone={p.published ? "good" : "plain"}>{p.published ? "On the website" : "Hidden"}</Tag>{!p.inStock && <Tag tone="bad">Out of stock</Tag>}{p.published && <Link href={`/product/${p.slug}`} target="_blank" className="btn-line"><ExternalLink className="size-4" />View on website</Link>}</>} />
    {p?.wpId && wpUrl() && <section className="panel flex flex-wrap items-center justify-between gap-4"><p className="max-w-xl text-sm">{p.followWp ? (both ? "This product is the same here and in WordPress. A change in either place updates the other." : "This product follows WordPress. If you change its details or prices here, it stops following, so your change is kept.") : p.pushDue ? "Your change is saved here and waiting to be sent to WordPress." : "This product differs from WordPress and is managed here. Changes in WordPress do not reach it."}</p><div className="flex flex-wrap gap-3"><PullButton id={id} follow={!p.followWp} />{!p.followWp && both && <RunButton what="send" id={id} />}</div></section>}
    <AForm action={saveProduct} submit="Save product" className="panel space-y-5" version={`${p?.wpHash}${p?.followWp}`}><input type="hidden" name="id" value={id} />
      <div className="grid gap-5 lg:grid-cols-2"><T n="name" l="Name" v={p?.name} /><T n="slug" l="Web address" v={p?.slug} h="Part after /product/. Changing it breaks old links." /></div>
      <div><p className="label">Pictures</p><ImagePicker name="images" value={p?.images ?? []} /></div>
      <T n="short" l="Short description" v={p?.short} area={3} /><Editor name="description" label="Full description" value={p?.description ?? ""} hint="Describe the product…" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4"><div><label className="label" htmlFor="mode">How it is priced</label><select id="mode" name="mode" defaultValue={p?.mode ?? "flat"} className="field"><option value="flat">One price per piece</option><option value="variant">Price depends on options</option><option value="quote">Request a quote</option></select></div><T n="price" l="Price per piece (₹)" v={p?.mode === "flat" ? rs(p.price) : ""} h="Only for one price per piece" /><T n="regular" l="Old price (₹)" v={p?.mode === "flat" && p.regular !== p.price ? rs(p.regular) : ""} h="Shown crossed out" /><T n="minQty" l="Minimum quantity" v={p?.minQty ?? 1} type="number" min={1} /></div>
      <T n="options" l="Options" area={7} v={p?.options.map((o) => `${o.name}: ${o.values.join(" | ")}`).join("\n")} h="One option per line, for example  Color: Red | Blue | Black.  If you rename a value, prices for the old value stop matching." />
      <div className="grid gap-5 sm:grid-cols-2"><T n="sizeOption" l="Size option" v={p?.sizeOption} h="Name of the option customers split by size, such as Size. Leave empty if none. For WordPress products this is worked out automatically." /><T n="bestSeller" l="Best seller score" v={p?.bestSeller ?? 0} type="number" min={0} h="Higher numbers show first. 0 keeps it out of Best Sellers." /></div>
      <details><summary className="label">Categories ({mine.length} chosen)</summary><div className="mt-2 grid max-h-72 gap-2 overflow-y-auto rounded-xl border border-line p-4 sm:grid-cols-3">{cats.map((c) => <label key={c.id} className="flex gap-2 text-sm"><input type="checkbox" name="category" value={c.id} defaultChecked={mine.some((m) => m.categoryId === c.id)} className="mt-1 accent-brand" />{c.name}</label>)}</div></details>
      <div className="flex gap-6"><C n="published" l="Show on website" v={p?.published ?? false} /><C n="inStock" l="In stock" v={p?.inStock ?? true} /></div></AForm>
    {p?.mode === "variant" && <section className="panel"><h2 className="mb-4 text-lg font-bold">Prices ({rows.length})</h2><PriceTable productId={id} options={p.options} rows={rows} sizeOption={p.sizeOption} /></section>}</div>;
}
