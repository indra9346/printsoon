"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Mic, Minus, Plus, Square, Trash2, Upload } from "lucide-react";
import { addToCart } from "@/app/actions/shop";
import { off, rupees } from "@/lib/format";
import { MAX_QTY, match, packSize, quantityOption, quote, type Priceable } from "@/lib/pricing";
import type { Attrs, Option, Sizes } from "@/lib/schema";
import { useStore } from "./store";

const COLORS: Record<string, string> = {
  black: "#111318", blue: "#2563c9", darkgreen: "#14532d", gray: "#8b8f98", green: "#2e9e4f", lime: "#b6d433", maroon: "#6b1420", orange: "#f07c1e", pink: "#f2a0c0", purple: "#6b2fa0", red: "#c62828", royalblue: "#2447c4", skyblue: "#8cc8ef", white: "#ffffff", yellow: "#f5d020",
  gold: "#c9a227", golden: "#c9a227", "metallic gold": "#c9a227", silver: "#c0c4cc", bronze: "#a0683a", brown: "#7a4a26", "dark red": "#8b1a1a",
};
const nice = (v: string) => v.replace(/([a-z])([A-Z])/g, "$1 $2");
type Up = { id: string; name: string };
async function upload(f: File): Promise<Up> {
  if (f.size > 10 * 1024 * 1024) throw new Error("Files must be under 10 MB.");
  const body = new FormData();
  body.append("file", f);
  const r = await fetch("/api/upload", { method: "POST", body }).then((x) => x.json()).catch(() => ({ error: "Upload failed. Please try again." }));
  if (r.error) throw new Error(r.error);
  return r;
}

function Step({ n, title, tag, children, plain }: { n: number; title: string; tag?: React.ReactNode; children: React.ReactNode; plain?: boolean }) {
  return (
    <section aria-label={title} className={plain ? "" : "rounded-2xl border border-line bg-mist/50 p-4"}>
      <div className="mb-4 flex items-center gap-3"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-peach text-xs font-bold text-brand-dark ring-1 ring-brand/20">{n}</span><h2 className="flex-1 text-[15px] font-semibold">{title}</h2>{tag && <span className="max-w-[55%] truncate rounded-full bg-brand-dark px-3 py-1 text-xs font-bold text-white">{tag}</span>}</div>
      {children}
    </section>
  );
}
function Choices({ o, value, set, disabled }: { o: Option; value: string; set: (v: string) => void; disabled: (v: string) => boolean }) {
  const swatch = /colou?rs?$/i.test(o.name) && o.values.some((v) => COLORS[v.toLowerCase()]);
  return (
    <div role="radiogroup" aria-label={o.name} className={swatch ? "flex flex-wrap gap-3" : "flex flex-wrap gap-2"}>
      {o.values.map((v) => {
        const on = v === value, hex = COLORS[v.toLowerCase()];
        const props = { role: "radio", "aria-checked": on, onClick: () => set(v), title: disabled(v) ? `${nice(v)}: price on request` : nice(v) };
        return swatch && hex ? (
          <button key={v} {...props} aria-label={nice(v)} style={{ background: hex }} className={`grid size-9 place-items-center rounded-full border border-navy/25 ring-offset-2 ${on ? "ring-2 ring-brand" : "hover:ring-2 hover:ring-navy/25"}`}>{on && <Check className="size-4 text-white mix-blend-difference" />}</button>
        ) : (
          <button key={v} {...props} className={`rounded-[10px] border bg-white px-4 py-2.5 text-left text-[13px] font-semibold transition ${on ? "border-brand bg-peach ring-1 ring-brand" : "border-line hover:border-navy/50"} ${disabled(v) ? "text-muted" : ""}`}>{nice(v)}</button>
        );
      })}
    </div>
  );
}
function Stepper({ value, set, min, max, label, small }: { value: number; set: (n: number) => void; min: number; max: number; label: string; small?: boolean }) {
  const [raw, setRaw] = useState(String(value));
  useEffect(() => setRaw(String(value)), [value]);
  const clamp = (n: number) => Math.max(min, Math.min(max, Number.isFinite(n) ? Math.round(n) : min));
  const b = `grid place-items-center rounded-lg bg-mist disabled:opacity-35 ${small ? "size-8" : "size-11"}`;
  return (
    <div className="flex items-center justify-between gap-1 rounded-xl border border-line bg-white p-1">
      <button aria-label={`Fewer ${label}`} disabled={value <= min} onClick={() => set(clamp(value - 1))} className={b}><Minus className="size-4" /></button>
      <input aria-label={label} inputMode="numeric" value={raw} onChange={(e) => { const s = e.target.value.replace(/\D/g, "").slice(0, 5); setRaw(s); if (s && clamp(+s) === +s) set(+s); }} onBlur={() => { const n = clamp(parseInt(raw, 10)); set(n); setRaw(String(n)); }} className={`min-w-0 bg-transparent text-center font-bold focus:outline-none ${small ? "w-9 text-sm" : "w-16 text-lg"}`} />
      <button aria-label={`More ${label}`} disabled={value >= max} onClick={() => set(clamp(value + 1))} className={b}><Plus className="size-4" /></button>
    </div>
  );
}

function Voice({ value, set, onError }: { value: Up | null; set: (v: Up | null) => void; onError: (s: string) => void }) {
  const rec = useRef<MediaRecorder | null>(null);
  const [state, setState] = useState<"idle" | "rec" | "busy">("idle");
  const [url, setUrl] = useState("");
  useEffect(() => () => { if (rec.current?.state === "recording") rec.current.stop(); }, []);
  const start = async () => {
    onError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream), chunks: Blob[] = [];
      const stop = setTimeout(() => r.state === "recording" && r.stop(), 120_000);
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = async () => {
        clearTimeout(stop);
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: r.mimeType });
        setState("busy");
        try {
          set(await upload(new File([blob], "voice-note.webm", { type: r.mimeType })));
          setUrl(URL.createObjectURL(blob));
        } catch (e) { onError((e as Error).message); }
        setState("idle");
      };
      rec.current = r;
      r.start();
      setState("rec");
    } catch { onError("Microphone access was not allowed. You can type your instructions instead."); }
  };
  return (
    <div className="mt-3 flex items-center gap-3 rounded-xl border border-line bg-white p-3">
      <button aria-label={state === "rec" ? "Stop recording" : "Record a voice note"} disabled={state === "busy"} onClick={() => (state === "rec" ? rec.current?.stop() : start())} className={`grid size-11 shrink-0 place-items-center rounded-full text-white ${state === "rec" ? "animate-pulse bg-red-700" : "bg-brand-dark"}`}>{state === "rec" ? <Square className="size-4 fill-white" /> : <Mic className="size-5" />}</button>
      <div className="min-w-0 flex-1 text-[13px]" aria-live="polite">{value && url ? <audio controls src={url} className="h-9 w-full" /> : <><b className="block">{state === "rec" ? "Recording… tap to stop" : state === "busy" ? "Saving…" : "Record a voice note"}</b><span className="text-xs text-muted">Optional, up to 2 minutes</span></>}</div>
      {value && <button aria-label="Delete voice note" onClick={() => { set(null); setUrl(""); }} className="p-2 text-muted hover:text-red-700"><Trash2 className="size-4" /></button>}
    </div>
  );
}

export type ConfigProduct = Priceable & { id: number; name: string };
export function Configurator({ p, whatsapp }: { p: ConfigProduct; whatsapp: string }) {
  const { setCart, open } = useStore();
  const qOpt = quantityOption(p);
  const sizeOpt = p.options.find((o) => o.name === p.sizeOption);
  const others = p.options.filter((o) => o !== qOpt && o !== sizeOpt);
  // Start on the cheapest combination that has a price, so the page never opens on "request a quote" needlessly.
  const [attrs, setAttrs] = useState<Attrs>(() => {
    const cheap = [...p.variations].sort((a, b) => a.price - b.price)[0];
    return Object.fromEntries(p.options.filter((o) => o !== sizeOpt).map((o) => [o.name, cheap?.attrs[o.name] && o.values.includes(cheap.attrs[o.name]) ? cheap.attrs[o.name] : o.values[0]]));
  });
  const [qty, setQty] = useState(p.mode === "flat" ? p.minQty : 1);
  const [sizes, setSizes] = useState<Sizes>({});
  const [file, setFile] = useState<Up | null>(null);
  const [voice, setVoice] = useState<Up | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<"" | "file" | "add">("");
  useEffect(() => {
    try {
      const s = sessionStorage.getItem("ps_logo");
      if (s) setFile(JSON.parse(s));
    } catch {}
  }, []);

  const price = quote(p, attrs);
  const pack = price?.pieces ?? 1;
  const pieces = qty * pack;
  const total = (price?.unit ?? 0) * qty;
  const saved = price ? (price.regular - price.unit) * qty : 0;
  const chosen = Object.values(sizes).reduce((a, b) => a + b, 0);
  const tiers = useMemo(() => {
    if (!qOpt) return [];
    const t = qOpt.values.map((v) => { const m = match(p, { ...attrs, [qOpt.name]: v }); return { v, n: packSize(v), price: m?.price ?? null, each: m ? m.price / packSize(v) : null }; });
    // One price for every quantity is not a bulk discount, so it is not advertised as one.
    const base = new Set(t.map((x) => x.price).filter(Boolean)).size > 1 ? t.find((x) => x.each)?.each : undefined;
    return t.map((x) => ({ ...x, less: base && x.each && x.each < base ? Math.round((1 - x.each / base) * 100) : 0 }));
  }, [attrs, p, qOpt]);
  const nextTier = tiers.find((t) => price && qty === 1 && t.n > pack && t.less > 0 && t.each && t.each < price.unit / pack);
  // Some options only go together (for example "Front & Back" with a two-sided print size).
  // Picking one moves the others to the closest combination that has a price.
  const set = (k: string, v: string) => {
    setError("");
    setAttrs((a) => {
      const next = { ...a, [k]: v };
      if (p.mode !== "variant" || match(p, next)) return next;
      let best = next, score = -1;
      for (const x of p.variations) {
        if (x.attrs[k] !== undefined && x.attrs[k] !== v) continue;
        const merged = { ...next, ...Object.fromEntries(Object.entries(x.attrs).filter(([n, val]) => n !== p.sizeOption && val)) };
        const same = Object.keys(a).filter((n) => merged[n] === a[n]).length;
        if (same > score) [best, score] = [merged, same];
      }
      return best;
    });
  };
  const unpriced = (k: string, v: string) => p.mode === "variant" && !p.variations.some((x) => x.attrs[k] === undefined || x.attrs[k] === v);

  const choose = async (f?: File) => {
    if (!f) return;
    setBusy("file");
    setError("");
    try { setFile(await upload(f)); } catch (e) { setError((e as Error).message); }
    setBusy("");
  };
  const add = async () => {
    setBusy("add");
    setError("");
    try {
      const r = await addToCart({ productId: p.id, attrs, sizes: sizeOpt ? sizes : null, qty, fileId: file?.id, voiceId: voice?.id, note });
      if ("error" in r) setError(r.error);
      else { setCart(r); setSizes({}); open(); }
    } catch { setError("Could not add to cart. Check your connection and try again."); }
    setBusy("");
  };
  const summary = `${p.name} (${Object.entries(attrs).map(([k, v]) => `${k}: ${v}`).join(", ")})`;
  const canBuy = p.mode !== "quote" && p.inStock;
  let n = 0;
  return (
    <div className="space-y-4">
      <div aria-live="polite">
        {price ? (
          <><p className="flex flex-wrap items-baseline gap-x-3 gap-y-1"><b className="text-[34px] font-extrabold leading-none">{rupees(price.unit)}</b><span className="text-sm text-muted">{qOpt ? `for ${pack} pcs` : "/ piece"}</span>{price.regular > price.unit && <><s className="text-muted">{rupees(price.regular)}</s><span className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-800">{off(price.unit, price.regular)}% OFF</span></>}</p>
            <p className="mt-2 text-xs text-muted">{pack > 1 ? `${rupees(Math.round(price.unit / pack))} per piece · ` : ""}{rupees(total)} for {pieces} {pieces === 1 ? "piece" : "pieces"}</p></>
        ) : <p className="text-2xl font-extrabold">{p.inStock ? "Price on request" : "Out of stock"}</p>}
      </div>

      {others.map((o) => <Step key={o.name} n={++n} title={o.name} tag={nice(attrs[o.name])}>{o.values.length > 1 ? <Choices o={o} value={attrs[o.name]} set={(v) => set(o.name, v)} disabled={(v) => unpriced(o.name, v)} /> : <p className="text-sm text-muted">{nice(o.values[0])}</p>}</Step>)}

      {canBuy && (
        <Step n={++n} title="How many?" tag={price ? `${pieces} pcs` : undefined}>
          {qOpt && (
            <><p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">Quantity pricing</p>
              <div role="radiogroup" aria-label="Quantity" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {tiers.map((t) => (
                  <button key={t.v} role="radio" aria-checked={attrs[qOpt.name] === t.v} onClick={() => set(qOpt.name, t.v)} className={`rounded-[10px] border bg-white px-2 py-2.5 text-center ${attrs[qOpt.name] === t.v ? "border-brand bg-peach ring-1 ring-brand" : "border-line hover:border-navy/50"}`}>
                    <span className="block text-xs text-muted">{/^\d+$/.test(t.v) ? `${t.v} pcs` : t.v}</span><b className="block text-sm">{t.price ? rupees(t.price) : "Quote"}</b><span className={`text-[11px] font-semibold ${t.less ? "text-green-700" : "text-muted"}`}>{t.less ? `${t.less}% less each` : t.each ? `${rupees(Math.round(t.each))} each` : "Ask us"}</span>
                  </button>
                ))}
              </div></>
          )}
          {price && (
            <div className={`flex flex-wrap items-center gap-4 ${qOpt ? "mt-4" : ""}`}><Stepper label={qOpt ? "packs" : "pieces"} value={qty} set={setQty} min={p.mode === "flat" ? p.minQty : 1} max={MAX_QTY} /><p className="text-sm"><b>{qOpt ? `${qty} × ${pack} pcs` : `${qty} pieces`}</b><span className="block text-xs text-muted">{rupees(total)} total{p.mode === "flat" && p.minQty > 1 ? ` · minimum ${p.minQty}` : ""}</span></p></div>
          )}
          {nextTier && price && <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-green-50 p-3 text-[13px] text-green-900"><span>Take <b>{nextTier.n} pcs</b> and pay {rupees(Math.round(nextTier.each!))} each, saving {rupees(Math.round(price.unit / pack - nextTier.each!))} per piece.</span><button onClick={() => set(qOpt!.name, nextTier.v)} className="shrink-0 rounded-full bg-green-700 px-4 py-2 text-xs font-bold text-white">Make it {nextTier.n}</button></div>}
        </Step>
      )}

      {sizeOpt && price && (
        <Step n={++n} title={sizeOpt.name} tag={`${chosen}/${pieces} selected`}>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {sizeOpt.values.map((s) => <div key={s} className="rounded-xl border border-line bg-white p-2 text-center"><b className="mb-1.5 block text-sm">{s}</b><Stepper small label={`size ${s}`} value={sizes[s] ?? 0} set={(v) => { setSizes((z) => ({ ...z, [s]: v })); setError(""); }} min={0} max={(sizes[s] ?? 0) + Math.max(0, pieces - chosen)} /></div>)}
          </div>
          <div className="mt-4 h-1.5 overflow-hidden rounded bg-line"><div className="h-full bg-brand transition-all" style={{ width: `${Math.min(100, (chosen / pieces) * 100)}%` }} /></div>
          <p className="mt-2 text-[13px] text-muted" aria-live="polite">{chosen === pieces ? "✓ All sizes chosen" : chosen < pieces ? `Choose sizes for ${pieces - chosen} more` : `Remove ${chosen - pieces} to match your quantity`}</p>
        </Step>
      )}

      <Step n={++n} title="Your logo or design" tag={file ? "Added" : "Optional"}>
        <label className="flex items-center gap-4 rounded-xl border border-dashed border-navy/30 bg-white p-4 focus-within:border-brand hover:border-brand">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-peach text-brand">{file ? <Check /> : <Upload className="size-5" />}</span>
          <span className="min-w-0 text-xs text-muted"><b className="block truncate text-sm text-navy">{busy === "file" ? "Uploading…" : file ? file.name : "Upload your logo"}</b>{file ? "Tap to replace" : "PNG, JPG, PDF, AI, CDR or SVG · up to 10 MB. You can also send it after ordering."}</span>
          <input type="file" className="sr-only" disabled={!!busy} accept=".png,.jpg,.jpeg,.webp,.pdf,.ai,.eps,.cdr,.svg" onChange={(e) => { choose(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
        {file && <button className="mt-2 text-xs font-semibold text-brand-dark underline" onClick={() => { setFile(null); sessionStorage.removeItem("ps_logo"); }}>Remove file</button>}
        <textarea aria-label="Special instructions" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} rows={3} placeholder="Any text or special instructions? (optional)" className="field mt-3" />
        <Voice value={voice} set={setVoice} onError={setError} />
      </Step>

      <div className="rounded-2xl bg-white p-4 shadow-card">
        {price && <dl className="mb-4 space-y-2 border-b border-dashed border-line pb-4 text-[13px]"><Row k="Quantity" v={`${pieces} pieces`} />{pack > 1 && <Row k="Price per piece" v={rupees(Math.round(price.unit / pack))} />}{saved > 0 && <Row k="You save" v={rupees(saved)} good />}<div className="flex items-end justify-between pt-2"><dt>Total</dt><dd className="text-[26px] font-extrabold leading-none">{rupees(total)}</dd></div></dl>}
        {error && <p role="alert" className="mb-3 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
        {canBuy && price ? <button onClick={add} disabled={!!busy} className="btn-navy w-full uppercase tracking-wide">{busy === "add" ? "Adding…" : "Add to cart"}</button> : <Link href={`/quote?product=${encodeURIComponent(summary)}`} className="btn-brand w-full">Request a quote</Link>}
        <a href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hello PrintSoon, I am interested in ${summary}.`)}`} target="_blank" rel="noopener" className="btn-line mt-3 w-full">Ask on WhatsApp</a>
      </div>
    </div>
  );
}
const Row = ({ k, v, good }: { k: string; v: string; good?: boolean }) => <div className="flex justify-between"><dt className="text-muted">{k}</dt><dd className={`font-semibold ${good ? "text-green-700" : ""}`}>{v}</dd></div>;
