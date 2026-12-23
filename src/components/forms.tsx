"use client";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useState } from "react";
import { Star } from "lucide-react";
import { addReview, sendMessage, trackOrder, type FormState } from "@/app/actions/shop";

type Field = { name: string; label: string; type?: string; required?: boolean; area?: boolean; value?: string; auto?: string; placeholder?: string };
export const Trap = () => <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] size-px" />;
export function Input({ f }: { f: Field }) {
  const props = { id: f.name, name: f.name, required: f.required, defaultValue: f.value, placeholder: f.placeholder, className: "field" };
  return <div><label htmlFor={f.name} className="label">{f.label}{!f.required && <span className="font-normal text-muted"> (optional)</span>}</label>{f.area ? <textarea {...props} rows={5} maxLength={3000} /> : <input {...props} type={f.type ?? "text"} autoComplete={f.auto} />}</div>;
}
export const Notice = ({ s }: { s: FormState }) => (s?.error || s?.ok ? <p role={s.error ? "alert" : "status"} className={`rounded-xl p-3 text-sm font-semibold ${s.error ? "bg-red-50 text-red-700" : "bg-green-50 text-green-800"}`}>{s.error ?? s.ok}</p> : null);

/** Any simple form. Typed values stay in place when the server reports a problem. */
export function SimpleForm({ action, fields, submit, hidden, children }: { action: (s: FormState, f: FormData) => Promise<FormState>; fields: Field[]; submit: string; hidden?: Record<string, string>; children?: React.ReactNode }) {
  const [state, run, busy] = useActionState(action, null);
  const [key, setKey] = useState(0);
  useEffect(() => { if (state?.ok) setKey((k) => k + 1); }, [state]);
  return (
    <form key={key} method="post" onSubmit={(e) => { e.preventDefault(); const d = new FormData(e.currentTarget); startTransition(() => run(d)); }} className="relative space-y-4">
      {Object.entries(hidden ?? {}).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <Trap />
      {fields.map((f) => <Input key={f.name} f={f} />)}
      {children}
      <Notice s={state} />
      <button disabled={busy} className="btn-brand w-full">{busy ? "Please wait…" : submit}</button>
    </form>
  );
}
export function MessageForm({ kind, product }: { kind: "contact" | "quote"; product?: string }) {
  return <SimpleForm action={sendMessage} hidden={{ kind }} submit={kind === "quote" ? "Request quote" : "Send message"} fields={[
    { name: "name", label: "Your name", required: true, auto: "name" }, { name: "email", label: "Email", type: "email", required: true, auto: "email" }, { name: "phone", label: "Mobile number", type: "tel", auto: "tel" },
    ...(kind === "quote" ? [{ name: "product", label: "Product", value: product }] : []),
    { name: "body", label: kind === "quote" ? "Quantity, size and other details" : "Your message", area: true, required: true },
  ]} />;
}
export function ReviewForm({ productId }: { productId: number }) {
  const [r, setR] = useState(0);
  return (
    <SimpleForm action={addReview} hidden={{ productId: String(productId), rating: String(r) }} submit="Submit review" fields={[{ name: "name", label: "Your name", required: true }, { name: "body", label: "Your review", area: true, required: true }]}>
      <div role="radiogroup" aria-label="Star rating" className="flex gap-1">{[1, 2, 3, 4, 5].map((i) => <button type="button" key={i} role="radio" aria-checked={r === i} aria-label={`${i} star${i > 1 ? "s" : ""}`} onClick={() => setR(i)} className="p-1"><Star className={`size-7 ${i <= r ? "fill-star text-star" : "text-navy/30"}`} /></button>)}</div>
    </SimpleForm>
  );
}
export function TrackForm() {
  const router = useRouter();
  return <SimpleForm submit="Track order" action={async (s, f) => { const r = await trackOrder(s, f); if ("url" in r) { router.push(r.url); return null; } return r; }} fields={[{ name: "number", label: "Order number", required: true, placeholder: "PS2612231234" }, { name: "email", label: "Email used for the order", type: "email", required: true, auto: "email" }]} />;
}
