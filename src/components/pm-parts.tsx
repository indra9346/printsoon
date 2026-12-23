"use client";
// Moving parts of the PrintMine format: offer bar, headline word, preview demo and footer lists.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Copy, Gift, PenLine, Sparkle, Star, Truck } from "lucide-react";
import { Mockup, MOCKUPS, type Kind } from "./mockups";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** One offer at a time with arrows, swipe and a progress line. Waits while pointed at or focused. */
export function PmOffers({ items, coupon }: { items: string[]; coupon: { code: string; text: string } | null }) {
  const all = [...(coupon ? [{ text: coupon.text, code: coupon.code }] : []), ...items.map((text) => ({ text, code: "" }))];
  const [at, setAt] = useState(0);
  const [back, setBack] = useState(false);
  const [done, setDone] = useState(false);
  const x = useRef(0);
  if (!all.length) return null;
  const n = all.length;
  const go = (d: number) => { setBack(d < 0); setAt((i) => (i + d + n) % n); };
  const icon = (t: string) => { const I = /ship|deliver/i.test(t) ? Truck : /off|coin|gift/i.test(t) ? Gift : /design|support/i.test(t) ? PenLine : Star; return <I className="pm-offers-ic" />; };
  return (
    <div role="region" aria-label="Offers" className="pm-offers">
      <div className="pm-offers-in" onPointerDown={(e) => { x.current = e.clientX; }} onPointerUp={(e) => { const d = e.clientX - x.current; if (n > 1 && Math.abs(d) > 40) go(d < 0 ? 1 : -1); }}>
        {n > 1 && <button aria-label="Previous offer" onClick={() => go(-1)}><ArrowLeft /></button>}
        <div className="pm-offers-track">
          {all.map((m, i) => (
            <p key={m.text} aria-hidden={i !== at} inert={i !== at} className={i === at ? "is-on" : i === (at + (back ? 1 : n - 1)) % n ? (back ? "to-right" : "to-left") : back ? "to-left" : "to-right"}>
              {icon(m.text)}<span className="truncate">{m.text}</span>
              {m.code && <button className={`pm-ticket ${done ? "is-done" : ""}`} onClick={() => navigator.clipboard?.writeText(m.code).then(() => { setDone(true); setTimeout(() => setDone(false), 1800); }, () => {})}><span aria-live="polite">{done ? "Copied!" : m.code}</span><Copy aria-label="Copy code" /></button>}
            </p>
          ))}
        </div>
        {n > 1 && <button aria-label="Next offer" onClick={() => go(1)}><ArrowRight /></button>}
      </div>
      {n > 1 && <i key={at} aria-hidden className="pm-offers-line" onAnimationEnd={() => { if (!calm()) go(1); }} />}
    </div>
  );
}

export function PmWord({ words }: { words: string[] }) {
  const [at, setAt] = useState(0);
  const [run, setRun] = useState(false);
  useEffect(() => {
    if (calm()) return;
    setRun(true);
    const t = setInterval(() => { if (!document.hidden) setAt((n) => (n + 1) % words.length); }, 2600);
    return () => clearInterval(t);
  }, [words.length]);
  return (
    <span className="pm-l2"><span className="sr-only">On {words.join(", ")}.</span>
      <span aria-hidden>On <span className={`pm-rot ${run ? "is-run" : ""}`}>{words.map((w, i) => <span key={w} className={i === at ? "is-on" : i === (at + words.length - 1) % words.length ? "is-out" : ""}>{w}.</span>)}</span></span>
    </span>
  );
}

const text = (a: string, b: string, c1: string, c2: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 70"><g font-family="Poppins,Arial,sans-serif" font-weight="800" text-anchor="middle"><text x="60" y="32" font-size="27" fill="${c1}">${a}</text><text x="60" y="60" font-size="27" fill="${c2}">${b}</text></g></svg>`)}`;
const DEMOS: { file: string; logo: string; colors: string[] }[] = [
  { file: "printsoon-logo.png", logo: "/brand/logo.png", colors: ["#f2b6cd", "#b9bdc6", "#e9edf5", "#ffffff", "#ffffff", "#ffffff"] },
  { file: "your-logo.png", logo: text("YOUR", "LOGO", "#f4531f", "#8a93a8"), colors: ["#17181c", "#f1c40f", "#12294d", "#ffffff", "#17181c", "#c9a27a"] },
  { file: "your-brand.svg", logo: text("YOUR", "BRAND", "#1d6fd8", "#16a34a"), colors: ["#ffffff", "#c9ced8", "#ffffff", "#ffffff", "#ffffff", "#ffffff"] },
];
const KINDS: Kind[] = ["tshirt", "hoodie", "cap", "mug", "card", "bag"];
const LINES = ["Uploading your logo…", "Placing your logo on every product…", "Placing your logo on every product…", "Ready! Your logo on 6 products"];
const HOLD = [1300, 700, 1900, 2600];

/** File uploads, a light bar sweeps the logo onto six products, ticks appear, then the next logo. */
export function PmDemo() {
  const [s, setS] = useState({ demo: 0, step: 3 });
  const box = useRef<HTMLAnchorElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (calm() || !box.current) return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.25 });
    io.observe(box.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!seen) return;
    const t = setTimeout(() => setS(({ demo, step }) => (step < 3 ? { demo, step: step + 1 } : { demo: (demo + 1) % DEMOS.length, step: 0 })), HOLD[s.step]);
    return () => clearTimeout(t);
  }, [seen, s]);
  const d = DEMOS[s.demo];
  return (
    <Link ref={box} href="/preview" aria-label="Generate my free preview" className="pm-demo">
      <span aria-hidden key={s.demo} className={`contents step-${s.step}`}>
        <span className="pm-demo-bar"><i /><i /><i /><b>PrintSoon Preview</b></span>
        <span className="pm-demo-up">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <span className="pm-demo-thumb"><img src={d.logo} alt="" /></span>
          <span className="min-w-0 flex-1"><b className="block truncate text-[13px] font-bold leading-[1.3]">{d.file}</b><small>{s.step ? "Uploaded ✓ Background removed" : "Uploading…"}</small><span className="pm-demo-track"><i /></span></span>
        </span>
        <span className="pm-demo-status"><i />{LINES[s.step]}</span>
        <span className="pm-demo-grid">
          {KINDS.map((k, i) => (
            <span key={k} className="pm-demo-tile"><span className="relative block"><Mockup kind={k} color={d.colors[i]} /><span className="pm-demo-after"><Mockup kind={k} color={d.colors[i]} logo={d.logo} /></span></span><span className="pm-demo-name">{MOCKUPS[k].label}</span><span className="pm-demo-tick"><Check strokeWidth={3.5} /></span></span>
          ))}
          <span className="pm-demo-label">Before · plain</span>
          <span className="pm-demo-line"><Sparkle /></span>
        </span>
        <span className="pm-demo-dots">{DEMOS.map((x, i) => <i key={x.file} className={i === s.demo ? "is-on" : ""} />)}</span>
        <span className="pm-demo-try">Try it with your logo →</span>
      </span>
    </Link>
  );
}

/** Footer list: always open on computers, opens with a tap on phones. */
export function PmFootList({ title, items }: { title: string; items: [string, string][] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`pm-foot-list ${open ? "is-open" : ""}`}>
      <h2><span className="hidden md:block">{title}</span><button className="md:hidden" aria-expanded={open} onClick={() => setOpen(!open)}>{title}<i aria-hidden /></button></h2>
      <div><ul>{items.map(([h, t]) => <li key={h}><Link href={h}>{t}</Link></li>)}</ul></div>
    </div>
  );
}
export function PmMore({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return <div className="pm-foot-about"><p className={open ? "" : "line-clamp-3"}>{children}</p><button aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Read less" : "Read more"}</button></div>;
}
