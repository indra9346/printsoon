"use client";
import { startTransition, useActionState } from "react";
import { saveFormat } from "@/app/actions/admin";
import type { Settings } from "@/lib/config";
import { Notice } from "./forms";

export function FormatSwitch({ format }: { format: Settings["format"] }) {
  const [state, run, busy] = useActionState(saveFormat, null);
  const on = format === "printmine";
  const flip = () => { const f = new FormData(); f.set("format", on ? "printsoon" : "printmine"); startTransition(() => run(f)); };
  return (
    <div className="panel space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div><h2 id="pm-label" className="text-lg font-bold">PrintMine format</h2><p id="pm-help" className="text-sm text-muted">{on ? "On: visitors see the PrintMine format." : "Off: visitors see the printsoon.in style."}</p></div>
        <button type="button" role="switch" aria-checked={on} aria-labelledby="pm-label" aria-describedby="pm-help" disabled={busy} onClick={flip} className="flex items-center gap-3 rounded-full py-1 text-sm font-bold disabled:opacity-60">
          <span>{busy ? "Changing…" : on ? "Enabled" : "Disabled"}</span>
          <span aria-hidden className={`relative h-8 w-14 rounded-full transition ${on ? "bg-[#0f8a4f]" : "bg-[#cfc2e4]"}`}><i className={`absolute left-1 top-1 size-6 rounded-full bg-white shadow transition-transform ${on ? "translate-x-6" : ""}`} /></span>
        </button>
      </div>
      <Notice s={state} />
    </div>
  );
}
