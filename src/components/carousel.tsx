"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
/** Swipeable row with arrow buttons and a progress line. */
export function Carousel({ children, head, item = "w-[46%] sm:w-[31%] lg:w-[calc(25%-15px)]", foot, accent = "bg-navy" }: { children: React.ReactNode[]; head: React.ReactNode; item?: string; foot?: React.ReactNode; accent?: string }) {
  const row = useRef<HTMLUListElement>(null);
  const [s, setS] = useState({ at: 0, size: 1 });
  const read = useCallback(() => {
    const e = row.current;
    if (e) setS({ at: e.scrollLeft / e.scrollWidth, size: e.clientWidth / e.scrollWidth });
  }, []);
  useEffect(() => {
    read();
    addEventListener("resize", read);
    return () => removeEventListener("resize", read);
  }, [read]);
  const go = (d: number) => row.current?.scrollBy({ left: d * row.current.clientWidth * 0.8, behavior: "smooth" });
  const more = s.size < 0.99;
  const arrow = "hidden size-10 place-items-center rounded-full border border-line hover:border-navy disabled:opacity-35 sm:grid";
  return (
    <div>
      <div className="mb-5 flex items-end justify-between gap-4">
        <div className="min-w-0 flex-1">{head}</div>
        {more && <div className="flex gap-2"><button aria-label="Previous" disabled={s.at < 0.01} onClick={() => go(-1)} className={arrow}><ChevronLeft className="size-5" /></button><button aria-label="Next" disabled={s.at + s.size > 0.99} onClick={() => go(1)} className={arrow}><ChevronRight className="size-5" /></button></div>}
      </div>
      <ul ref={row} onScroll={read} className="noscroll -mx-1 flex snap-x gap-3 overflow-x-auto px-1 py-2 sm:gap-5">{children.map((c, i) => <li key={i} className={`shrink-0 snap-start ${item}`}>{c}</li>)}</ul>
      {(more || foot) && (
        <div className="mt-5 flex items-center justify-between gap-6">
          {more ? <div className={`h-[3px] w-40 overflow-hidden rounded bg-line ${foot ? "" : "mx-auto"}`}><div className={`h-full rounded ${accent}`} style={{ width: `${s.size * 100}%`, transform: `translateX(${(s.at / s.size) * 100}%)` }} /></div> : <span />}
          {foot}
        </div>
      )}
    </div>
  );
}
