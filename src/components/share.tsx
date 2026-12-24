"use client";
import { useState } from "react";
import { Check, Link2, MessageCircle, Share2 } from "lucide-react";
export function Share({ title, url }: { title: string; url: string }) {
  const [done, setDone] = useState(false);
  const b = "btn-line !min-h-11 !px-4 !py-2 !text-sm";
  return <div className="flex flex-wrap gap-2"><a className={b} target="_blank" rel="noopener" href={`https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`}><MessageCircle className="size-4" />WhatsApp</a><a className={b} target="_blank" rel="noopener" href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}><Share2 className="size-4" />LinkedIn</a><button type="button" className={b} onClick={async () => { try { await navigator.clipboard.writeText(url); setDone(true); setTimeout(() => setDone(false), 2000); } catch { prompt("Copy this link", url); } }}>{done ? <Check className="size-4" /> : <Link2 className="size-4" />}{done ? "Copied" : "Copy link"}</button></div>;
}
