"use client";
import { useState } from "react";
import { ArrowUp, X } from "lucide-react";
/** Chooses products by typing; the names come from the "products" suggestion list on the page. */
export function ProductChips({ name, value }: { name: string; value: string[] }) {
  const [list, setList] = useState(value);
  const [t, setT] = useState("");
  const add = (v: string) => { const s = v.trim().replace(/^.*\/product\//, ""); if (s && !list.includes(s)) setList([...list, s]); setT(""); };
  return <div className="space-y-2"><input type="hidden" name={name} value={list.join(" ")} />{list.length > 0 && <ol className="space-y-1.5">{list.map((s, i) => <li key={s} className="flex items-center gap-1 rounded-lg border border-line py-1 pl-3 pr-1 text-[13px]"><span className="min-w-0 flex-1 truncate">{s}</span><button type="button" aria-label={`Move ${s} up`} disabled={!i} className="grid size-8 place-items-center disabled:opacity-25" onClick={() => setList((l) => { const c = [...l]; [c[i], c[i - 1]] = [c[i - 1], c[i]]; return c; })}><ArrowUp className="size-4" /></button><button type="button" aria-label={`Remove ${s}`} className="grid size-8 place-items-center" onClick={() => setList(list.filter((x) => x !== s))}><X className="size-4" /></button></li>)}</ol>}<div className="flex gap-2"><input aria-label="Add a product" list="products" value={t} placeholder="Type a product name" className="field" onChange={(e) => { const v = e.target.value; if ((e.nativeEvent as InputEvent).inputType === "insertReplacementText" || !(e.nativeEvent as InputEvent).inputType) add(v); else setT(v); }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(t); } }} /><button type="button" className="btn-line shrink-0" onClick={() => add(t)}>Add</button></div></div>;
}
