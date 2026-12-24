"use client";
import { useEffect, useRef, useState } from "react";
import { Bold, Code, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Pilcrow, Quote, Redo2, Underline, Undo2 } from "lucide-react";
import { upload } from "./admin-list";

const KEEP: Record<string, string[]> = { P: [], BR: [], B: [], STRONG: [], I: [], EM: [], U: [], H2: [], H3: [], H4: [], UL: [], OL: [], LI: [], A: ["href"], TABLE: [], THEAD: [], TBODY: [], TR: [], TD: ["colspan", "rowspan"], TH: ["colspan", "rowspan"], BLOCKQUOTE: [], IMG: ["src", "alt"] };
/** Keeps headings, lists, links and pictures; drops the colours and code that come along from Word or other websites. */
function tidy(html: string) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const walk = (n: Element) => {
    for (const c of Array.from(n.children)) {
      if (["SCRIPT", "STYLE", "META", "TITLE", "IFRAME", "OBJECT", "SVG", "svg"].includes(c.tagName)) { c.remove(); continue; }
      walk(c);
      let x: Element = c;
      const to = c.tagName === "H1" ? "h2" : /^H[56]$/.test(c.tagName) ? "h4" : /^(DIV|SECTION|ARTICLE)$/.test(c.tagName) && !c.querySelector("p,h2,h3,h4,ul,ol,table,blockquote,div") ? "p" : "";
      if (to) { x = doc.createElement(to); x.append(...Array.from(c.childNodes)); c.replaceWith(x); }
      else if (!(c.tagName in KEEP)) { c.replaceWith(...Array.from(c.childNodes)); continue; }
      for (const a of Array.from(x.attributes)) if (!(KEEP[x.tagName] ?? []).includes(a.name)) x.removeAttribute(a.name);
      for (const k of ["href", "src"]) { const v = x.getAttribute(k); if (v && !/^(https:|mailto:|tel:|\/(?!\/)|#)/i.test(v.trim())) x.removeAttribute(k); }
      if (x.tagName === "IMG" && !x.getAttribute("src")) x.remove();
    }
  };
  walk(doc.body);
  return doc.body.innerHTML;
}
type Ask = { what: "link" | "image"; url: string; text: string } | null;
/** Writes an article the way it will look. What is typed is sent as HTML in a normal form field, and only after a real change. */
export function Editor({ name, value, label, hint = "Start writing here…" }: { name: string; value: string; label: string; hint?: string }) {
  const page = useRef<HTMLDivElement>(null), spot = useRef<Range | null>(null);
  const [html, setHtml] = useState(value);
  const [code, setCode] = useState(false);
  const [ask, setAsk] = useState<Ask>(null);
  const [msg, setMsg] = useState("");
  const [on, setOn] = useState<Record<string, boolean>>({});
  const [first] = useState(value);
  // The page is filled once; afterwards the browser owns what is inside it.
  useEffect(() => { if (page.current && !code) page.current.innerHTML = tidy(html); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [code]);
  useEffect(() => {
    const look = () => {
      const s = getSelection();
      if (!s?.rangeCount || !page.current?.contains(s.anchorNode)) return;
      const q = (c: string) => { try { return document.queryCommandState(c); } catch { return false; } };
      const block = String(document.queryCommandValue("formatBlock")).toLowerCase();
      setOn({ bold: q("bold"), italic: q("italic"), underline: q("underline"), insertUnorderedList: q("insertUnorderedList"), insertOrderedList: q("insertOrderedList"), [block]: true });
    };
    document.addEventListener("selectionchange", look);
    return () => document.removeEventListener("selectionchange", look);
  }, []);
  const read = () => { const h = page.current!.innerHTML; setHtml(/^(<p>)?(<br>)?(<\/p>)?$/.test(h) ? "" : tidy(h)); };
  const run = (c: string, v?: string) => { page.current?.focus(); document.execCommand("defaultParagraphSeparator", false, "p"); document.execCommand(c, false, v); read(); };
  const block = (t: string) => run("formatBlock", on[t] ? "p" : t);
  const mark = () => { const s = getSelection(); spot.current = s?.rangeCount && page.current?.contains(s.anchorNode) ? s.getRangeAt(0).cloneRange() : null; };
  const back = () => { page.current?.focus(); const s = getSelection(); if (spot.current && s) { s.removeAllRanges(); s.addRange(spot.current); } };
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const put = () => {
    if (!ask) return;
    const url = ask.what === "link" && ask.url && !/^(https?:|mailto:|tel:|\/|#)/i.test(ask.url) ? `https://${ask.url}` : ask.url.replace(/^http:/i, "https:");
    if (!url) return setAsk(null);
    back();
    if (ask.what === "image") run("insertHTML", `<p><img src="${esc(url)}" alt="${esc(ask.text)}"></p><p><br></p>`);
    else if (spot.current && !spot.current.collapsed) run("createLink", url);
    else run("insertHTML", `<a href="${esc(url)}">${esc(ask.text || url)}</a>&nbsp;`);
    setAsk(null);
  };
  const B = ({ c, t, I, act }: { c?: string; t: string; I: typeof Bold; act: () => void }) => <button type="button" title={t} aria-label={t} aria-pressed={c ? !!on[c] : undefined} disabled={code} className="disabled:opacity-30" onMouseDown={(e) => e.preventDefault()} onClick={act}><I className="size-[18px]" /></button>;
  const words = html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  return (
    <div>
      <p className="label" id={`${name}-l`}>{label}</p>
      <div className="adm-ed">
        <div className="adm-tools" role="toolbar" aria-label="Text style">
          <B c="p" t="Normal text" I={Pilcrow} act={() => run("formatBlock", "p")} /><B c="h2" t="Heading" I={Heading2} act={() => block("h2")} /><B c="h3" t="Small heading" I={Heading3} act={() => block("h3")} />
          <B c="bold" t="Bold" I={Bold} act={() => run("bold")} /><B c="italic" t="Italic" I={Italic} act={() => run("italic")} /><B c="underline" t="Underline" I={Underline} act={() => run("underline")} />
          <B c="insertUnorderedList" t="Bullet list" I={List} act={() => run("insertUnorderedList")} /><B c="insertOrderedList" t="Numbered list" I={ListOrdered} act={() => run("insertOrderedList")} /><B c="blockquote" t="Quote" I={Quote} act={() => block("blockquote")} />
          <B t="Add link" I={Link2} act={() => { mark(); setAsk({ what: "link", url: "", text: "" }); }} />
          <label title="Add picture" onMouseDown={mark} className={code ? "pointer-events-none opacity-30" : "cursor-pointer"}><ImagePlus className="size-[18px]" /><span className="sr-only">Add picture</span><input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; setMsg("Uploading the picture…"); const r = await upload(f, true); setMsg(r.error ?? ""); if (r.url) setAsk({ what: "image", url: r.url, text: "" }); }} /></label>
          <B t="Undo" I={Undo2} act={() => run("undo")} /><B t="Redo" I={Redo2} act={() => run("redo")} />
          <button type="button" aria-pressed={code} className="!ml-auto gap-1.5 !px-3" style={{ gridAutoFlow: "column" }} onClick={() => setCode(!code)}><Code className="size-4" />HTML</button>
        </div>
        {ask && <div className="flex flex-wrap items-end gap-2 border-b border-line bg-(--tint) p-3">
          {ask.what === "link" && <label className="flex-1 basis-52 text-[13px] font-semibold">Link address<input autoFocus list="links" className="field mt-1" placeholder="/visiting-cards or https://…" value={ask.url} onChange={(e) => setAsk({ ...ask, url: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); put(); } }} /></label>}
          {(ask.what === "image" || !spot.current || spot.current.collapsed) && <label className="flex-1 basis-52 text-[13px] font-semibold">{ask.what === "image" ? "What the picture shows" : "Words to click"}<input autoFocus={ask.what === "image"} className="field mt-1" value={ask.text} onChange={(e) => setAsk({ ...ask, text: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); put(); } }} /></label>}
          <button type="button" className="btn-navy" onClick={put}>{ask.what === "image" ? "Place picture" : "Add link"}</button><button type="button" className="btn-line" onClick={() => setAsk(null)}>Cancel</button></div>}
        {code
          ? <textarea aria-label={`${label} as HTML`} rows={18} className="block w-full rounded-b-xl p-4 font-mono text-[13px] outline-none" value={html} onChange={(e) => setHtml(e.target.value)} />
          : <div ref={page} role="textbox" aria-multiline aria-labelledby={`${name}-l`} contentEditable suppressContentEditableWarning data-hint={hint} className="adm-page rich relative !space-y-0" onInput={read} onPaste={(e) => { e.preventDefault(); const h = e.clipboardData.getData("text/html"), t = e.clipboardData.getData("text/plain"); run("insertHTML", h ? tidy(h) : t.split(/\n{2,}/).map((p) => (t.includes("\n\n") ? `<p>${esc(p).replace(/\n/g, "<br>")}</p>` : esc(p).replace(/\n/g, "<br>"))).join("")); }} onDrop={(e) => e.preventDefault()} />}
      </div>
      <textarea hidden readOnly name={name} value={html === first ? first : html} />
      <p className="mt-1.5 flex justify-between gap-3 text-xs text-muted"><span role="status" className={/fail|must|please/i.test(msg) ? "text-red-700" : ""}>{msg}</span><span>{words} words, about {Math.max(1, Math.round(words / 200))} min to read</span></p>
    </div>
  );
}
