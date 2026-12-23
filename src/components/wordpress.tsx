"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { connectNow, pullProduct, sendProduct, sendWaiting, syncNow } from "@/app/actions/wordpress";
import type { FormState } from "@/app/actions/shop";
import { Notice } from "./forms";

export function SyncButton({ running, message }: { running: boolean; message: string }) {
  const router = useRouter();
  const [s, set] = useState<FormState>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!running) return; const t = setInterval(() => router.refresh(), 3000); return () => clearInterval(t); }, [running, router]);
  return <div className="space-y-3"><button className="btn-brand" disabled={running || busy} onClick={async () => { setBusy(true); try { const r = await syncNow(); set(r?.error ? r : null); router.refresh(); } catch { set({ error: "Could not start. Please try again." }); } setBusy(false); }}>{running || busy ? "Checking…" : "Sync now"}</button><p role="status" className="text-sm">{message}</p><Notice s={s} /></div>;
}
export function PullButton({ id, follow }: { id: number; follow: boolean }) {
  const router = useRouter();
  const [s, set] = useState<FormState>(null);
  const [busy, setBusy] = useState(false);
  return <div className="space-y-2"><button type="button" className="btn-line" disabled={busy} onClick={async () => { if (follow && !confirm("Replace your changes to this product with what is in WordPress?")) return; setBusy(true); try { set(await pullProduct(id, follow)); router.refresh(); } catch { set({ error: "Could not update. Please try again." }); } setBusy(false); }}>{busy ? "Updating…" : follow ? "Follow WordPress again" : "Update from WordPress now"}</button><Notice s={s} /></div>;
}
export function RunButton({ what, id, plain }: { what: "connect" | "waiting" | "send"; id?: number; plain?: boolean }) {
  const router = useRouter();
  const [s, set] = useState<FormState>(null);
  const [busy, setBusy] = useState(false);
  const text = { connect: ["Connect both ways", "Connecting…"], waiting: ["Send now", "Sending…"], send: ["Send my version to WordPress", "Sending…"] }[what];
  return <div className="space-y-2"><button type="button" className={plain ? "btn-line" : "btn-brand"} disabled={busy} onClick={async () => { if (what === "send" && !confirm("Replace this product in WordPress with the version here?")) return; setBusy(true); try { set(await (what === "connect" ? connectNow() : what === "waiting" ? sendWaiting() : sendProduct(id!))); router.refresh(); } catch { set({ error: "That did not work. Please try again." }); } setBusy(false); }}>{busy ? text[1] : text[0]}</button><Notice s={s} /></div>;
}
export function Copy({ label, value, secret }: { label: string; value: string; secret?: boolean }) {
  const [done, setDone] = useState(false);
  return <div><p className="label">{label}</p><div className="flex gap-2"><input readOnly aria-label={label} type={secret ? "password" : "text"} value={value} autoComplete="off" className="field" onFocus={(e) => e.target.select()} /><button type="button" className="btn-line shrink-0" onClick={async () => { await navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 2000); }}>{done ? "Copied" : "Copy"}</button></div></div>;
}
