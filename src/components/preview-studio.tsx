"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Upload } from "lucide-react";
import { Mockup, MOCKUPS, type Kind } from "./mockups";

const KINDS = Object.keys(MOCKUPS) as Kind[];
const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

/** Clears a plain white background by flooding in from the edges, so white inside the logo stays. */
async function prepareLogo(src: string, strip: boolean) {
  const img = await load(src);
  const k = Math.min(1, 800 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  const w = (c.width = Math.max(1, Math.round(img.width * k))), h = (c.height = Math.max(1, Math.round(img.height * k)));
  const g = c.getContext("2d")!;
  g.drawImage(img, 0, 0, w, h);
  if (strip) {
    const d = g.getImageData(0, 0, w, h), px = d.data, seen = new Uint8Array(w * h), todo: number[] = [];
    for (let x = 0; x < w; x++) todo.push(x, (h - 1) * w + x);
    for (let y = 0; y < h; y++) todo.push(y * w, y * w + w - 1);
    while (todo.length) {
      const p = todo.pop()!;
      if (seen[p]) continue;
      seen[p] = 1;
      const i = p * 4;
      if (px[i + 3] > 10 && Math.min(px[i], px[i + 1], px[i + 2]) < 236) continue;
      px[i + 3] = 0;
      const x = p % w;
      if (x > 0) todo.push(p - 1);
      if (x < w - 1) todo.push(p + 1);
      if (p >= w) todo.push(p - w);
      if (p < w * (h - 1)) todo.push(p + w);
    }
    g.putImageData(d, 0, 0);
  }
  return c.toDataURL("image/png");
}
function textLogo(t: string, color: string) {
  const c = document.createElement("canvas"), g = c.getContext("2d")!;
  const font = "800 96px Poppins, Arial, sans-serif";
  g.font = font;
  c.width = Math.ceil(g.measureText(t).width) + 20;
  c.height = 130;
  g.font = font;
  g.fillStyle = color;
  g.textBaseline = "middle";
  g.fillText(t, 10, 68);
  return c.toDataURL("image/png");
}

export function PreviewStudio() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [src, setSrc] = useState("");
  const [text, setText] = useState("");
  const [textColor, setTextColor] = useState("#f4531f");
  const [strip, setStrip] = useState(true);
  const [logo, setLogo] = useState("/brand/logo.png");
  const [kind, setKind] = useState<Kind>("tshirt");
  const [colors, setColors] = useState<Partial<Record<Kind, string>>>({});
  const [pos, setPos] = useState({ x: 0, y: 0, scale: 1 });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number; k: number } | null>(null);
  const color = colors[kind] ?? MOCKUPS[kind].colors[0];

  useEffect(() => {
    let live = true;
    if (src) prepareLogo(src, strip).then((l) => live && setLogo(l), () => live && setError("This image could not be opened. Try a PNG or JPG."));
    else setLogo(text.trim() ? textLogo(text.trim(), textColor) : "/brand/logo.png");
    return () => { live = false; };
  }, [src, strip, text, textColor]);

  const choose = (f?: File) => {
    if (!f) return;
    setError("");
    if (f.size > 10 * 1024 * 1024) return setError("Files must be under 10 MB.");
    if (!/^image\/(png|jpe?g|webp|svg\+xml)$/.test(f.type)) return setError("For the live preview use PNG, JPG, WEBP or SVG. You can add PDF, AI or CDR files on the product page.");
    if (src) URL.revokeObjectURL(src);
    setFile(f);
    setSrc(URL.createObjectURL(f));
  };
  const order = async () => {
    setBusy(true);
    setError("");
    try {
      let f = file;
      if (!f && text.trim()) f = new File([await (await fetch(logo)).blob()], `${text.trim().slice(0, 40)}.png`, { type: "image/png" });
      if (f) {
        const body = new FormData();
        body.append("file", f);
        const r = await (await fetch("/api/upload", { method: "POST", body })).json();
        if (r.error) return setError(r.error);
        sessionStorage.setItem("ps_logo", JSON.stringify(r));
      }
      router.push(`/product/${MOCKUPS[kind].slug}`);
    } catch {
      setError("Upload failed. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div>
        <div className="touch-none select-none overflow-hidden rounded-3xl border border-line"
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, ox: pos.x, oy: pos.y, k: 400 / e.currentTarget.clientWidth }; }}
          onPointerMove={(e) => { const d = drag.current; if (d) { const lim = (n: number) => Math.max(-70, Math.min(70, n)); setPos((p) => ({ ...p, x: lim(d.ox + (e.clientX - d.x) * d.k), y: lim(d.oy + (e.clientY - d.y) * d.k) })); } }}
          onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)}>
          <Mockup kind={kind} color={color} logo={logo} {...pos} className="mx-auto max-h-[62vh] w-full cursor-move" />
        </div>
        <p className="mt-2 text-center text-xs text-muted">Drag the logo to move it. This is a guide; our team shares the final proof before printing.</p>
        <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-8">
          {KINDS.map((k) => (
            <button key={k} aria-pressed={k === kind} onClick={() => { setKind(k); setPos({ x: 0, y: 0, scale: 1 }); }} className={`overflow-hidden rounded-xl border-2 text-[11px] font-semibold ${k === kind ? "border-brand" : "border-line hover:border-navy/40"}`}>
              <Mockup kind={k} color={colors[k] ?? MOCKUPS[k].colors[0]} logo={logo} /><span className="block py-1.5">{MOCKUPS[k].label}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-5">
        <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); choose(e.dataTransfer.files[0]); }} className="flex items-center gap-4 rounded-2xl border-2 border-dashed border-brand/50 bg-peach p-5 focus-within:border-brand">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-white text-brand"><Upload /></span>
          <span><b className="block">{file ? file.name : "Upload your logo"}</b><span className="text-xs text-muted">PNG, JPG, WEBP or SVG, up to 10 MB</span></span>
          <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" onChange={(e) => choose(e.target.files?.[0])} />
        </label>
        {src ? (
          <div className="flex items-center justify-between text-sm">
            <label className="flex items-center gap-2 font-medium"><input type="checkbox" checked={strip} onChange={(e) => setStrip(e.target.checked)} className="size-4 accent-brand" />Remove white background</label>
            <button className="font-semibold text-brand-dark underline" onClick={() => { setSrc(""); setFile(null); }}>Remove logo</button>
          </div>
        ) : (
          <div><label className="label" htmlFor="brand">Or type your brand name</label><div className="flex gap-2"><input id="brand" maxLength={24} value={text} onChange={(e) => setText(e.target.value)} className="field" placeholder="Your brand" /><input type="color" aria-label="Text colour" value={textColor} onChange={(e) => setTextColor(e.target.value)} className="h-12 w-14 shrink-0 rounded-xl border border-line bg-white p-1" /></div></div>
        )}
        <fieldset><legend className="label">Product colour</legend><div className="flex flex-wrap gap-3">{MOCKUPS[kind].colors.map((c) => <button key={c} aria-label={`Colour ${c}`} aria-pressed={c === color} onClick={() => setColors({ ...colors, [kind]: c })} style={{ background: c }} className={`size-9 rounded-full border border-navy/25 ${c === color ? "ring-2 ring-brand ring-offset-2" : ""}`} />)}</div></fieldset>
        <div><label htmlFor="size" className="label">Logo size</label><input id="size" type="range" min={0.4} max={1.6} step={0.05} value={pos.scale} onChange={(e) => setPos({ ...pos, scale: +e.target.value })} className="w-full accent-brand" /></div>
        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
        <button className="btn-brand w-full" disabled={busy} onClick={order}>{busy ? "Saving your logo…" : `Order this ${MOCKUPS[kind].label}`}<ArrowRight className="size-4" /></button>
        <p className="text-xs text-muted">Your logo stays on this device until you press the order button.</p>
      </div>
    </div>
  );
}
