"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

type Obj = [type: "sphere" | "ring" | "cube", left: number, top: number, size: number, c1: string, c2: string, delay: number, depth: number];
const OBJECTS: Obj[] = [
  ["sphere", 6, 14, 120, "#ff4fa3", "#e6007e", 0, 0.06], ["sphere", 88, 22, 90, "#5fd0ff", "#00aeef", 1.5, 0.1], ["sphere", 78, 72, 140, "#ffd76a", "#ffa416", 3, 0.05],
  ["sphere", 14, 78, 70, "#a98bff", "#7c3aed", 2, 0.12], ["ring", 92, 52, 110, "#e6007e", "#7c3aed", 0, 0.08], ["ring", 4, 46, 80, "#00aeef", "#16b364", 2, 0.1],
  ["cube", 70, 8, 54, "#ff6a13", "#ffc21a", 1, 0.14], ["cube", 30, 92, 44, "#00aeef", "#7c3aed", 2.5, 0.09], ["cube", 50, 40, 36, "#e6007e", "#ffc21a", 4, 0.16],
];
const TILT = ".ps-card:not(.ps-flat), .ps-ring > span, .ps-tilt";

/** Floating 3D objects, hover tilt with a moving light, and the scroll reveal. Decoration only: without it every part of the page is still visible. */
export function Scene() {
  const scene = useRef<HTMLDivElement>(null);
  const path = usePathname();

  // Objects follow the mouse and drift while scrolling; cards tilt towards the pointer.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const stop = new AbortController();
    const on = { passive: true, signal: stop.signal };
    let mx = 0, my = 0, raf = 0;
    const paint = () => {
      raf = 0;
      [...(scene.current?.children ?? [])].forEach((o, i) => {
        const k = OBJECTS[i][7];
        (o as HTMLElement).style.translate = `${(mx * k * 260).toFixed(1)}px ${(my * k * 200 - scrollY * k).toFixed(1)}px`;
      });
    };
    const request = () => { raf ||= requestAnimationFrame(paint); };
    addEventListener("scroll", request, on);
    request();
    if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
      let card: HTMLElement | null = null, ev: PointerEvent | null = null, tilt = 0;
      const rest = () => {
        if (!card) return;
        card.classList.remove("is-tilting");
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
        card = null;
      };
      const lean = () => {
        tilt = 0;
        if (!card || !ev) return;
        const r = card.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
        const max = card.classList.contains("ps-tilt") ? 3 : 9;
        card.style.setProperty("--rx", `${((0.5 - y) * max).toFixed(2)}deg`);
        card.style.setProperty("--ry", `${((x - 0.5) * max).toFixed(2)}deg`);
        card.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
        card.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
      };
      addEventListener("pointermove", (e) => {
        mx = e.clientX / innerWidth - 0.5;
        my = e.clientY / innerHeight - 0.5;
        request();
        ev = e;
        const c = e.target instanceof Element ? e.target.closest<HTMLElement>(TILT) : null;
        if (c !== card) {
          rest();
          // A card that is still arriving finishes its reveal first.
          if (c && !c.closest(".ps3d-rev")) {
            card = c;
            c.classList.add("ps3d-tilt", "is-tilting");
            if (c.matches(".ps-card") && !c.querySelector(":scope > .ps3d-glare")) c.appendChild(Object.assign(document.createElement("span"), { className: "ps3d-glare" }));
          }
        }
        if (card) tilt ||= requestAnimationFrame(lean);
      }, on);
      document.documentElement.addEventListener("pointerleave", rest, on);
    }
    return () => { stop.abort(); cancelAnimationFrame(raf); };
  }, []);

  // Parts below the fold swing up as they come into view. Anything already on screen is left alone.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const marked: HTMLElement[] = [];
    const done = (e: HTMLElement) => e.classList.remove("ps3d-rev", "ps3d-in");
    const show = (e: HTMLElement) => {
      e.classList.add("ps3d-in");
      setTimeout(done, 1400, e);
    };
    document.querySelectorAll<HTMLElement>("main [data-rev], main .ps-card").forEach((e, i) => {
      if (e.parentElement?.closest(".ps3d-rev, .ps-view, .noscroll, dialog") || e.getBoundingClientRect().top < innerHeight) return;
      e.style.setProperty("--rd", `${(i % 4) * 70}ms`);
      e.classList.add("ps3d-rev");
      marked.push(e);
    });
    let raf = 0;
    const check = () => {
      raf = 0;
      const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 80;
      for (let i = marked.length - 1; i >= 0; i--) if (end || !marked[i].getClientRects().length || marked[i].getBoundingClientRect().top < innerHeight * 0.96 + 40) show(marked.splice(i, 1)[0]);
    };
    const request = () => { raf ||= requestAnimationFrame(check); };
    addEventListener("scroll", request, { passive: true });
    addEventListener("resize", request);
    const late = [1600, 4100].map((t) => setTimeout(check, t));
    return () => {
      removeEventListener("scroll", request);
      removeEventListener("resize", request);
      cancelAnimationFrame(raf);
      late.forEach(clearTimeout);
      marked.forEach(done);
    };
  }, [path]);

  return (
    <div ref={scene} className="ps3d-scene" aria-hidden>
      {OBJECTS.map(([type, left, top, size, c1, c2, delay]) => (
        <div key={left} className={`ps3d-obj ps3d-${type}`} style={{ left: `${left}%`, top: `${top}%`, "--s": `${size}px`, "--c1": c1, "--c2": c2, "--dl": `${delay}s` } as React.CSSProperties}>
          {type === "ring" && <i />}
          {type === "cube" && <i>{[1, 2, 3, 4, 5, 6].map((f) => <b key={f} />)}</i>}
        </div>
      ))}
    </div>
  );
}
