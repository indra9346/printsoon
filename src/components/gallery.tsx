"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
export function Gallery({ images, name }: { images: string[]; name: string }) {
  const [i, setI] = useState(0);
  const zoom = useRef<HTMLDialogElement>(null);
  const n = images.length;
  if (!n) return <div className="grid aspect-square place-items-center rounded-3xl bg-mist p-8 text-center text-xl font-bold text-muted">{name}</div>;
  const go = (d: number) => setI((i + d + n) % n);
  const arrow = "absolute top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full border-2 border-navy bg-white";
  return (
    <div onKeyDown={(e) => { if (e.key === "ArrowLeft") go(-1); if (e.key === "ArrowRight") go(1); }}>
      <div className="relative aspect-square overflow-hidden rounded-3xl border border-line bg-mist">
        <Image key={images[i]} src={images[i]} alt={`${name}${n > 1 ? `, photo ${i + 1} of ${n}` : ""}`} fill priority sizes="(max-width:1024px) 100vw, 580px" className="object-contain" />
        {n > 1 && <><button aria-label="Previous photo" onClick={() => go(-1)} className={`${arrow} left-3`}><ChevronLeft /></button><button aria-label="Next photo" onClick={() => go(1)} className={`${arrow} right-3`}><ChevronRight /></button></>}
        <button aria-label="View larger" onClick={() => zoom.current?.showModal()} className="absolute bottom-3 right-3 grid size-10 place-items-center rounded-full bg-white shadow-md"><Expand className="size-4" /></button>
      </div>
      {n > 1 && <div className="noscroll mt-3 flex gap-3 overflow-x-auto p-1">{images.map((s, k) => <button key={s} aria-label={`Show photo ${k + 1}`} aria-current={k === i} onClick={() => setI(k)} className={`relative size-[72px] shrink-0 overflow-hidden rounded-xl border-2 ${k === i ? "border-brand" : "border-line"}`}><Image src={s} alt="" fill sizes="72px" className="object-cover" /></button>)}</div>}
      <dialog ref={zoom} aria-label={`${name} photo`} onClick={() => zoom.current?.close()} className="m-auto max-h-[94vh] max-w-[94vw] bg-transparent backdrop:bg-navy/80">
        <button aria-label="Close photo" className="absolute right-3 top-3 grid size-10 place-items-center rounded-full bg-white"><X /></button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={images[i]} alt={name} className="max-h-[92vh] rounded-2xl bg-white object-contain" />
      </dialog>
    </div>
  );
}
