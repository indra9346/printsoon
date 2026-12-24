"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { arrange, checkRazorpay, quickProduct, resetSection, testMail } from "@/app/actions/site";
import type { FormState } from "@/app/actions/shop";
import type { ListKey, SectionKey } from "@/lib/home-data";
import { Notice } from "./forms";

/** One button that asks the server for something and tells the result. */
export function DoButton({ what, children, busy: wait }: { what: "razorpay" | "mail"; children: React.ReactNode; busy: string }) {
  const [s, set] = useState<FormState>(null);
  const [busy, go] = useTransition();
  return <div className="space-y-2"><button type="button" className="btn-line" disabled={busy} onClick={() => go(async () => { try { set(await (what === "mail" ? testMail() : checkRazorpay())); } catch { set({ error: "That did not work. Please try again." }); } })}>{busy ? wait : children}</button><Notice s={s} /></div>;
}
export function SectionTools({ k, name, shown, first, last, move }: { k: SectionKey; name: string; shown: boolean; first: boolean; last: boolean; move: boolean }) {
  const [busy, go] = useTransition();
  const run = (w: "show" | "hide" | "up" | "down") => go(async () => { await arrange(k, w); });
  const b = "grid size-9 place-items-center rounded-lg hover:bg-(--tint) disabled:opacity-25";
  return <span className="flex items-center gap-1.5">{move && <><button type="button" className={b} disabled={first || busy} aria-label={`Move ${name} up`} onClick={() => run("up")}><ArrowUp className="size-4" /></button><button type="button" className={b} disabled={last || busy} aria-label={`Move ${name} down`} onClick={() => run("down")}><ArrowDown className="size-4" /></button></>}<button type="button" role="switch" aria-checked={shown} aria-label={`Show ${name}`} disabled={busy} className="adm-switch disabled:opacity-60" onClick={() => run(shown ? "hide" : "show")} /></span>;
}
export function ResetButton({ k }: { k: ListKey }) {
  const [busy, go] = useTransition();
  return <button type="button" disabled={busy} className="text-sm font-semibold text-muted underline" onClick={() => { if (confirm("Put this part back to the way the website started? Your changes to it are lost.")) go(async () => { await resetSection(k); }); }}>{busy ? "Putting back…" : "Put back the original"}</button>;
}
export function ProductSwitch({ id, name, on }: { id: number; name: string; on: boolean }) {
  const [busy, go] = useTransition();
  return <button type="button" role="switch" aria-checked={on} aria-label={`Show ${name} on the website`} disabled={busy} className="adm-switch disabled:opacity-60" onClick={() => go(async () => { await quickProduct(id, "published", on ? 0 : 1); })} />;
}
export function BestScore({ id, name, value }: { id: number; name: string; value: number }) {
  const router = useRouter();
  const [v, setV] = useState(String(value));
  const [busy, go] = useTransition();
  const save = () => { if (v === String(value) || busy) return; go(async () => { const r = await quickProduct(id, "best", Number(v)); if (r?.error) setV(String(value)); router.refresh(); }); };
  return <input aria-label={`Best seller score of ${name}`} inputMode="numeric" value={v} onChange={(e) => setV(e.target.value.replace(/\D/g, "").slice(0, 7))} onBlur={save} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} className={`w-20 rounded-lg border border-navy/20 bg-white px-2 py-1.5 text-right ${busy ? "opacity-50" : ""}`} />;
}
/** Bars for one measure. Pointing at a bar, or moving to it with Tab, shows its exact amount; the table under it lists all of them. */
export function Bars({ data, label }: { data: { name: string; value: number; text: string; sub?: string }[]; label: string }) {
  const [at, setAt] = useState<number | null>(null);
  const top = Math.max(...data.map((d) => d.value), 1), best = data.findIndex((d) => d.value === top), show = at ?? (data[best]?.value ? best : null);
  const step = Math.ceil(data.length / 7);
  return (
    <figure>
      <figcaption className="mb-2 flex min-h-11 items-baseline justify-between gap-3 text-sm"><span className="font-semibold">{label}</span><span aria-live="polite" className="text-right">{show === null ? "Nothing yet" : <>{at === null && <span className="text-muted">Highest: </span>}<b>{data[show].text}</b> <span className="text-muted">on {data[show].name}{data[show].sub && `, ${data[show].sub}`}</span></>}</span></figcaption>
      <div className="flex h-40 items-end gap-[2px] border-b border-[#cfc2e4]" onPointerLeave={() => setAt(null)}>{data.map((d, i) => <button type="button" key={d.name} aria-label={`${d.name}: ${d.text}`} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(null)} className="flex h-full flex-1 items-end justify-center rounded-t focus-visible:-outline-offset-2"><span className={`block w-full max-w-[24px] rounded-t-[4px] ${at === i ? "bg-[#5b21b6]" : "bg-[#7c3aed]"}`} style={{ height: d.value ? `max(3px, ${(d.value / top) * 100}%)` : 0 }} /></button>)}</div>
      <div aria-hidden className="mt-1.5 flex gap-[2px] text-xs text-muted">{data.map((d, i) => <span key={d.name} className="flex-1 whitespace-nowrap text-center">{i % step === 0 ? d.name : ""}</span>)}</div>
      <details className="mt-3 text-sm"><summary className="font-semibold text-(--ink)">Show as a table</summary><table className="mt-2"><tbody>{data.map((d) => <tr key={d.name}><td>{d.name}</td><td className="font-semibold">{d.text}</td><td>{d.sub}</td></tr>)}</tbody></table></details>
    </figure>
  );
}
