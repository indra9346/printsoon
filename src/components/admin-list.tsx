"use client";
import Image from "next/image";
import { useId, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import type { FieldDef } from "@/lib/home-data";

export async function upload(file: File, wide = false): Promise<{ url?: string; error?: string }> {
  const b = new FormData();
  b.append("file", file);
  return fetch(`/api/admin-image${wide ? "?wide=1" : ""}`, { method: "POST", body: b }).then((x) => x.json()).catch(() => ({ error: "Upload failed. Please try again." }));
}
type Row = Record<string, string>;
function Picture({ value, wide, label, onChange }: { value: string; wide?: boolean; label: string; onChange: (v: string) => void }) {
  const [msg, setMsg] = useState("");
  return <div className={wide ? "w-full max-w-[340px]" : "w-[132px]"}>
    <span className={`relative block overflow-hidden rounded-xl border border-line bg-mist ${wide ? "aspect-[4/1]" : "aspect-square"}`}>{value && <Image src={value} alt="" fill sizes="340px" className="object-contain" />}</span>
    <label className="mt-1.5 block cursor-pointer text-center text-[13px] font-semibold text-brand-dark underline focus-within:outline-3">{msg === "Uploading…" ? msg : value ? `Change ${label.toLowerCase()}` : `Choose ${label.toLowerCase()}`}<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; setMsg("Uploading…"); const r = await upload(f, wide); setMsg(r.error ?? ""); if (r.url) onChange(r.url); }} /></label>
    {msg && msg !== "Uploading…" && <p role="alert" className="text-xs text-red-700">{msg}</p>}
  </div>;
}
/** A list that can be changed, reordered, added to and shortened. The result travels in one hidden field. "links" and "products" are suggestion lists on the page. */
export function ListEditor({ name, fields, value, add, max }: { name: string; fields: FieldDef[]; value: Row[]; add: string; max: number }) {
  const uid = useId();
  const [rows, setRows] = useState(() => value.map((v, i) => ({ k: i, v })));
  const [next, setNext] = useState(value.length);
  const put = (k: number, key: string, x: string) => setRows((r) => r.map((y) => (y.k === k ? { ...y, v: { ...y.v, [key]: x } } : y)));
  const move = (i: number, d: number) => setRows((r) => { const c = [...r]; [c[i], c[i + d]] = [c[i + d], c[i]]; return c; });
  const pics = fields.filter((f) => f.type === "image" || f.type === "wide"), texts = fields.filter((f) => !pics.includes(f));
  const b = "grid size-9 place-items-center rounded-lg hover:bg-(--tint) disabled:opacity-25";
  return (
    <div className="space-y-3">
      <input type="hidden" name={name} value={JSON.stringify(rows.map((r) => r.v))} />
      <ol className="space-y-3">{rows.map((r, i) => (
        <li key={r.k} className="flex flex-wrap gap-4 rounded-xl border border-line p-3.5 sm:flex-nowrap">
          {pics.length > 0 && <div className="flex max-w-full flex-wrap gap-3 sm:shrink-0">{pics.map((f) => <div key={f.key} className={f.type === "wide" ? "w-[260px]" : ""}><Picture value={r.v[f.key] ?? ""} wide={f.type === "wide"} label={f.label} onChange={(x) => put(r.k, f.key, x)} />{f.hint && <p className="text-center text-xs text-muted">{f.hint}</p>}</div>)}</div>}
          <div className="min-w-0 flex-1 basis-52 space-y-3">{texts.map((f) => { const id = `${uid}${r.k}${f.key}`; return <div key={f.key}><label htmlFor={id} className="label">{f.label}</label>{f.type === "area" ? <textarea id={id} rows={3} className="field" value={r.v[f.key] ?? ""} onChange={(e) => put(r.k, f.key, e.target.value)} /> : <input id={id} list={f.type === "link" ? "links" : f.type === "product" ? "products" : undefined} className="field" value={r.v[f.key] ?? ""} onChange={(e) => put(r.k, f.key, e.target.value)} />}{f.hint && <p className="mt-1 text-xs text-muted">{f.hint}</p>}</div>; })}</div>
          <div className="flex gap-1 sm:flex-col"><button type="button" className={b} aria-label={`Move ${i + 1} up`} disabled={!i} onClick={() => move(i, -1)}><ArrowUp className="size-4" /></button><button type="button" className={b} aria-label={`Move ${i + 1} down`} disabled={i === rows.length - 1} onClick={() => move(i, 1)}><ArrowDown className="size-4" /></button><button type="button" className={`${b} text-red-700`} aria-label={`Remove ${i + 1}`} onClick={() => setRows(rows.filter((x) => x.k !== r.k))}><Trash2 className="size-4" /></button></div>
        </li>))}</ol>
      {!rows.length && <p className="rounded-xl bg-(--tint) p-4 text-sm">Nothing here, so this part is not shown.</p>}
      {rows.length < max && <button type="button" className="btn-line" onClick={() => { setRows([...rows, { k: next, v: Object.fromEntries(fields.map((f) => [f.key, ""])) }]); setNext(next + 1); }}><Plus className="size-4" />{add}</button>}
    </div>
  );
}
