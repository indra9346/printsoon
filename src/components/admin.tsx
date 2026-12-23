"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { startTransition, useActionState, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { savePrices } from "@/app/actions/admin";
import type { FormState } from "@/app/actions/shop";
import type { Attrs, Option } from "@/lib/schema";
import { Notice } from "./forms";

const NAV = [["/admin", "Overview"], ["/admin/orders", "Orders"], ["/admin/products", "Products"], ["/admin/customers", "Customers"], ["/admin/reports", "Reports"], ["/admin/messages", "Messages"], ["/admin/reviews", "Reviews"], ["/admin/coupons", "Coupons"], ["/admin/content", "Pages & blog"], ["/admin/format", "Website format"], ["/admin/wordpress", "WordPress"], ["/admin/settings", "Settings"]];
export function AdminNav() {
  const at = usePathname();
  return <nav aria-label="Admin" className="noscroll flex gap-1 overflow-x-auto">{NAV.map(([h, t]) => { const here = h === "/admin" ? at === h : at.startsWith(h); return <Link key={h} href={h} aria-current={here ? "page" : undefined} className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold ${here ? "bg-white text-navy" : "text-white/80 hover:bg-white/10"}`}>{t}</Link>; })}</nav>;
}
export function AForm({ action, submit = "Save", children, className = "space-y-4", version }: { version?: string;  action: (s: FormState, f: FormData) => Promise<FormState>; submit?: string; children: React.ReactNode; className?: string }) {
  const [state, run, busy] = useActionState(action, null);
  return <form method="post" className={className} onSubmit={(e) => { e.preventDefault(); const d = new FormData(e.currentTarget); startTransition(() => run(d)); }}>{version === undefined ? children : <div key={version} className="space-y-5">{children}</div>}<Notice s={state} /><button disabled={busy} className="btn-brand">{busy ? "Saving…" : submit}</button></form>;
}
export function ConfirmButton({ text, children, ...p }: { text: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...p} onClick={(e) => { if (!confirm(text)) e.preventDefault(); }}>{children}</button>;
}
export function ImagePicker({ name, value, single }: { name: string; value: string[]; single?: boolean }) {
  const [list, setList] = useState(value);
  const [msg, setMsg] = useState("");
  const add = async (files: FileList | null) => {
    for (const file of Array.from(files ?? [])) {
      setMsg("Uploading…");
      const b = new FormData();
      b.append("file", file);
      const r = await fetch("/api/admin-image", { method: "POST", body: b }).then((x) => x.json()).catch(() => ({ error: "Upload failed." }));
      if (r.error) return setMsg(r.error);
      setList((l) => (single ? [r.url] : [...l, r.url]));
    }
    setMsg("");
  };
  const move = (i: number, d: number) => setList((l) => { const c = [...l]; [c[i], c[i + d]] = [c[i + d], c[i]]; return c; });
  const b = "grid size-7 place-items-center rounded bg-white/95 shadow disabled:opacity-30";
  return (
    <div>
      <input type="hidden" name={name} value={single ? list[0] ?? "" : JSON.stringify(list)} />
      <ul className="flex flex-wrap gap-3">{list.map((s, i) => <li key={s} className="relative size-28 overflow-hidden rounded-xl border border-line"><Image src={s} alt={`Picture ${i + 1}`} fill sizes="112px" className="object-cover" /><span className="absolute inset-x-1 bottom-1 flex justify-between">{!single && <button type="button" className={b} aria-label="Move earlier" disabled={!i} onClick={() => move(i, -1)}><ArrowLeft className="size-4" /></button>}<button type="button" className={b} aria-label="Remove picture" onClick={() => setList(list.filter((x) => x !== s))}><X className="size-4" /></button>{!single && <button type="button" className={b} aria-label="Move later" disabled={i === list.length - 1} onClick={() => move(i, 1)}><ArrowRight className="size-4" /></button>}</span></li>)}
        <li><label className="grid size-28 place-items-center rounded-xl border border-dashed border-navy/30 text-center text-xs font-semibold focus-within:border-brand hover:border-brand">{msg === "Uploading…" ? msg : "Add picture"}<input type="file" accept="image/png,image/jpeg,image/webp" multiple={!single} className="sr-only" onChange={(e) => { add(e.target.files); e.target.value = ""; }} /></label></li></ul>
      {msg && msg !== "Uploading…" && <p role="alert" className="mt-2 text-sm text-red-700">{msg}</p>}
    </div>
  );
}

type Row = { id: number; attrs: Attrs; price: number; regular: number };
const rs = (n: number) => String(n / 100);
const paise = (s: string) => Math.round(Number(s.replace(/[₹,\s]/g, "")) * 100);
export function PriceTable({ productId, options, rows, sizeOption }: { productId: number; options: Option[]; rows: Row[]; sizeOption: string | null }) {
  const router = useRouter();
  const opts = options.filter((o) => o.name !== sizeOption);
  const [f, setF] = useState<Attrs>({});
  const [edits, setEdits] = useState<Record<number, { price: string; regular: string }>>({});
  const [gone, setGone] = useState<number[]>([]);
  const [page, setPage] = useState(0);
  const [pct, setPct] = useState("");
  const [fresh, setFresh] = useState<{ attrs: Attrs; price: string }>({ attrs: {}, price: "" });
  const [msg, setMsg] = useState<FormState>(null);
  const [busy, setBusy] = useState(false);
  const shown = useMemo(() => rows.filter((r) => !gone.includes(r.id) && Object.entries(f).every(([k, v]) => !v || r.attrs[k] === undefined || r.attrs[k] === v)), [rows, f, gone]);
  const val = (r: Row) => edits[r.id] ?? { price: rs(r.price), regular: rs(r.regular) };
  const put = (r: Row, x: Partial<{ price: string; regular: string }>) => setEdits((e) => ({ ...e, [r.id]: { ...val(r), ...x } }));
  const n = Object.keys(edits).length + gone.length;
  const save = async (extra: Row[] = []) => {
    const list = Object.entries(edits).filter(([i]) => !gone.includes(+i)).map(([i, x]) => ({ id: +i, price: paise(x.price), regular: Math.max(paise(x.regular || x.price), paise(x.price)) }));
    const all = [...list, ...extra];
    if (all.some((x) => !Number.isFinite(x.price) || !Number.isFinite(x.regular) || x.price < 100)) return setMsg({ error: "Every price must be a number of at least ₹1." });
    setBusy(true);
    try {
      const r = await savePrices(productId, all, gone);
      setMsg(r);
      if (r.ok) { setEdits({}); setGone([]); if (extra.length) setFresh({ attrs: {}, price: "" }); router.refresh(); }
    } catch { setMsg({ error: "Could not save. Please try again." }); }
    setBusy(false);
  };
  const sel = "rounded-lg border border-navy/20 bg-white px-2 py-2 text-sm";
  const inp = "w-28 rounded-lg border border-navy/20 px-2 py-1.5 text-right";
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        {opts.filter((o) => o.values.length > 1).map((o) => <label key={o.name} className="text-xs font-semibold"><span className="mb-1 block">{o.name}</span><select className={sel} value={f[o.name] ?? ""} onChange={(e) => { setF({ ...f, [o.name]: e.target.value }); setPage(0); }}><option value="">All</option>{o.values.map((v) => <option key={v}>{v}</option>)}</select></label>)}
      </div>
      <div className="flex flex-wrap items-center gap-3 rounded-xl bg-mist/60 p-3 text-sm"><span>Change the {shown.length} prices shown by</span><input aria-label="Percent" value={pct} onChange={(e) => setPct(e.target.value)} placeholder="e.g. 10 or -5" className={inp} />%<button type="button" className="rounded-lg bg-navy px-4 py-2 font-semibold text-white" onClick={() => { const k = 1 + Number(pct) / 100; if (!pct || !(k > 0.05 && k < 11)) return; setEdits((e) => ({ ...e, ...Object.fromEntries(shown.map((r) => { const c = val(r); const up = (s: string) => String(Math.round((paise(s) * k) / 100)); return [r.id, { price: up(c.price), regular: up(c.regular) }]; })) })); setPct(""); }}>Apply</button><span className="text-xs text-muted">Nothing changes on the website until you save.</span></div>
      <p className="text-xs text-muted">If more than one row fits a customer’s choice, the row nearest the top is used. New prices are added at the bottom.</p>
      <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-line text-left text-xs text-muted">{opts.map((o) => <th key={o.name} className="py-2 pr-3">{o.name}</th>)}<th className="pr-3">Price (₹)</th><th className="pr-3">Old price (₹)</th><th><span className="sr-only">Remove</span></th></tr></thead>
        <tbody>{shown.slice(page * 50, page * 50 + 50).map((r) => { const x = val(r); return <tr key={r.id} className={`border-b border-line ${edits[r.id] ? "bg-peach" : ""}`}>{opts.map((o) => <td key={o.name} className="py-2 pr-3">{r.attrs[o.name] ?? <i className="text-muted">Any</i>}</td>)}<td className="pr-3"><input aria-label="Price" inputMode="decimal" className={inp} value={x.price} onChange={(e) => put(r, { price: e.target.value })} /></td><td className="pr-3"><input aria-label="Old price" inputMode="decimal" className={inp} value={x.regular} onChange={(e) => put(r, { regular: e.target.value })} /></td><td><button type="button" aria-label="Remove this price" className="p-2 text-muted hover:text-red-700" onClick={() => setGone([...gone, r.id])}><X className="size-4" /></button></td></tr>; })}</tbody></table>{!shown.length && <p className="py-6 text-center text-muted">No prices here yet.</p>}</div>
      {shown.length > 50 && <div className="flex items-center gap-3 text-sm"><button type="button" className="font-semibold underline disabled:opacity-40" disabled={!page} onClick={() => setPage(page - 1)}>Previous</button>Page {page + 1} of {Math.ceil(shown.length / 50)}<button type="button" className="font-semibold underline disabled:opacity-40" disabled={(page + 1) * 50 >= shown.length} onClick={() => setPage(page + 1)}>Next</button></div>}
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-dashed border-navy/25 p-3">{opts.map((o) => <label key={o.name} className="text-xs font-semibold"><span className="mb-1 block">{o.name}</span><select className={sel} value={fresh.attrs[o.name] ?? ""} onChange={(e) => { const a = { ...fresh.attrs }; if (e.target.value) a[o.name] = e.target.value; else delete a[o.name]; setFresh({ ...fresh, attrs: a }); }}><option value="">Any</option>{o.values.map((v) => <option key={v}>{v}</option>)}</select></label>)}<input aria-label="New price" placeholder="Price ₹" className={inp} value={fresh.price} onChange={(e) => setFresh({ ...fresh, price: e.target.value })} /><button type="button" disabled={busy} className="rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white" onClick={() => save([{ id: 0, attrs: fresh.attrs, price: paise(fresh.price || "0"), regular: paise(fresh.price || "0") }])}>Add price</button></div>
      <Notice s={msg} />
      <div className="flex gap-3"><button type="button" className="btn-brand" disabled={!n || busy} onClick={() => save()}>{busy ? "Saving…" : n ? `Save ${n} ${n === 1 ? "change" : "changes"}` : "No price changes"}</button>{n > 0 && <button type="button" className="btn-line" onClick={() => { setEdits({}); setGone([]); }}>Undo</button>}</div>
    </div>
  );
}
