"use client";
import { useEffect, useState } from "react";
export function HeroWord({ words }: { words: string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((n) => (n + 1) % words.length), 2400);
    return () => clearInterval(t);
  }, [words.length]);
  return <span className="block text-brand"><span className="sr-only">On {words.join(", ")}.</span><span aria-hidden>On <span key={i} className="inline-block animate-rise underline decoration-brand/30 decoration-4 underline-offset-[10px]">{words[i]}.</span></span></span>;
}
