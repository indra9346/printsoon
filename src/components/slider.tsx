"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

type Props = {
  label: string;
  children: React.ReactNode[];
  /** Sets --per (items on screen) and --gap, for each screen size. */
  className: string;
  /** Milliseconds between moves, and for the move itself. */
  delay: number;
  speed?: number;
  arrows?: boolean;
  dots?: boolean;
};

/** Endless slider that moves by itself. Rests while pointed at, focused, touched or out of sight, and never starts when the visitor prefers less motion. */
export function Slider({ label, children, className, delay, speed = 500, arrows, dots }: Props) {
  const n = children.length;
  const [at, setAt] = useState(n);
  const [still, setStill] = useState(false);
  const [hold, setHold] = useState(false);
  const [seen, setSeen] = useState(false);
  const view = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const drag = useRef<{ x: number; y: number; dx: number; on: boolean } | null>(null);
  const moved = useRef(false);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    io.observe(view.current!);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (hold || !seen || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => { if (!document.hidden) setAt((a) => a + 1); }, delay + speed);
    return () => clearInterval(t);
  }, [hold, seen, delay, speed]);
  // Three copies sit side by side. After a move ends outside the middle copy, step back by one copy without anyone seeing it.
  useEffect(() => {
    if (at >= n && at < 2 * n) return;
    const t = setTimeout(() => { setStill(true); setAt((a) => ((a % n) + n) % n + n); }, speed + 30);
    return () => clearTimeout(t);
  }, [at, n, speed]);
  useEffect(() => {
    if (!still) return;
    let b = 0;
    const a = requestAnimationFrame(() => { b = requestAnimationFrame(() => setStill(false)); });
    return () => { cancelAnimationFrame(a); cancelAnimationFrame(b); };
  }, [still]);

  const go = (d: number) => setAt((a) => Math.max(0, Math.min(a + d, 2 * n)));
  const end = () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.on) return;
    track.current!.style.removeProperty("--drag");
    track.current!.classList.remove("still");
    const step = (track.current!.children[0] as HTMLElement).offsetWidth;
    if (Math.abs(d.dx) > 40) go(-Math.sign(d.dx) * Math.max(1, Math.round(Math.abs(d.dx) / step)));
    setTimeout(() => { moved.current = false; }, 0);
  };
  const item = (copy: number) => children.map((c, i) => {
    const k = copy * n + i;
    return <li key={k} data-now={k === at} aria-hidden={copy !== 1 || undefined} ref={(e) => { if (copy !== 1) e?.querySelectorAll("a,button").forEach((x) => x.setAttribute("tabindex", "-1")); }} onFocus={() => copy === 1 && setAt(k)}>{c}</li>;
  });
  const arrow = "ps-arrow absolute top-1/2 z-10 -mt-5 size-10 sm:-mt-[22px] sm:size-11";
  return (
    <div role="region" aria-roledescription="carousel" aria-label={label} className={className} onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHold(false)}>
      <div className="relative">
        <div
          ref={view}
          className="ps-view"
          onPointerDown={(e) => { if (e.isPrimary && e.button === 0) drag.current = { x: e.clientX, y: e.clientY, dx: 0, on: false }; }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            d.dx = e.clientX - d.x;
            if (!d.on && Math.abs(d.dx) > 6 && Math.abs(d.dx) > Math.abs(e.clientY - d.y)) {
              d.on = moved.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              track.current!.classList.add("still");
            }
            if (d.on) track.current!.style.setProperty("--drag", `${d.dx}px`);
          }}
          onPointerUp={end}
          onPointerCancel={end}
          onClickCapture={(e) => { if (moved.current) { e.preventDefault(); e.stopPropagation(); } }}
          onDragStart={(e) => e.preventDefault()}
        >
          <ul ref={track} className={`ps-track ${still ? "still" : ""}`} style={{ "--at-slide": at, "--speed": `${speed}ms` } as React.CSSProperties}>{item(0)}{item(1)}{item(2)}</ul>
        </div>
        {arrows && <><button aria-label="Previous" onClick={() => go(-1)} className={`${arrow} left-2 sm:left-3`}><ChevronLeft className="size-5" /></button><button aria-label="Next" onClick={() => go(1)} className={`${arrow} right-2 sm:right-3`}><ChevronRight className="size-5" /></button></>}
      </div>
      {dots && <div className="mt-3 flex justify-center">{children.map((_, i) => <button key={i} aria-label={`Go to slide ${i + 1}`} aria-current={at % n === i} onClick={() => setAt(n + i)} className="ps-dot" />)}</div>}
    </div>
  );
}
