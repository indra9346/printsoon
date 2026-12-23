"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { confirmRazorpay, placeOrder, priceCheckout } from "@/app/actions/shop";
import { STATES } from "@/lib/config";
import { rupees } from "@/lib/format";
import { Input } from "./forms";
import { CartLines, useStore } from "./store";

type Totals = Awaited<ReturnType<typeof priceCheckout>>;
type RzpResult = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
declare global { interface Window { Razorpay?: new (o: object) => { open: () => void; on: (e: string, f: () => void) => void } } }
const loadRazorpay = () => new Promise<void>((ok, no) => {
  if (window.Razorpay) return ok();
  const s = document.createElement("script");
  s.src = "https://checkout.razorpay.com/v1/checkout.js";
  s.onload = () => ok();
  s.onerror = () => no(new Error("Could not open the payment page. Check your connection and try again."));
  document.body.append(s);
});

export function CheckoutForm({ online, payLater, user }: { online: boolean; payLater: boolean; user: { name: string; email: string; phone: string | null } | null }) {
  const { cart, ready, setCart } = useStore();
  const router = useRouter();
  const [state, setState] = useState("");
  const [email, setEmail] = useState(user?.email ?? "");
  const [code, setCode] = useState("");
  const [coupon, setCoupon] = useState("");
  const [t, setT] = useState<Totals | null>(null);
  const [method, setMethod] = useState<"razorpay" | "manual">(online ? "razorpay" : "manual");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!cart.count) return;
    let live = true;
    priceCheckout(coupon, state, email).then((r) => live && setT(r), () => live && setError("Could not calculate the total. Check your connection."));
    return () => { live = false; };
    // The email only matters when a coupon is applied, so typing does not trigger a request each time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart, coupon, state]);
  if (!ready || !cart.count) return <div className="wrap max-w-2xl py-10"><CartLines /></div>;
  const total = t && "total" in t ? t : null;

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!total || busy) return;
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setBusy(true);
    setError("");
    try {
      const r = await placeOrder({ ...f, email, state, method, coupon: total.coupon ?? undefined, total: total.total } as Parameters<typeof placeOrder>[0]);
      if ("error" in r) { setError(r.error); setBusy(false); setT(await priceCheckout(coupon, state, email)); return; }
      const done = () => { setCart({ lines: [], subtotal: 0, count: 0, problem: false }); router.push(r.url); };
      if (!("razorpay" in r)) return done();
      await loadRazorpay();
      const z = r.razorpay;
      const box = new window.Razorpay!({
        key: z.key, order_id: z.order, amount: z.amount, currency: "INR", name: "PrintSoon", prefill: { name: z.name, email: z.email, contact: z.phone }, theme: { color: "#12294d" },
        handler: async (p: RzpResult) => { // Paid, but our server did not answer: the order page asks Razorpay again.
          const c = await confirmRazorpay(p.razorpay_order_id, p.razorpay_payment_id, p.razorpay_signature).catch(() => ({ ok: true as const })); if ("error" in c) { setError(c.error); setBusy(false); } else done(); },
        modal: { ondismiss: () => { setBusy(false); setError("Payment was not completed. Your cart is saved, so you can try again."); } },
      });
      box.open();
    } catch (x) { setError((x as Error).message || "Something went wrong. Please try again."); setBusy(false); }
  };
  return (
    <form method="post" onSubmit={submit} className="wrap grid gap-8 py-8 lg:grid-cols-[1.35fr_1fr]">
      <div className="space-y-6">
        <section className="panel space-y-4"><h2 className="text-lg font-bold">Contact</h2>
          <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" required autoComplete="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div className="grid gap-4 sm:grid-cols-2"><Input f={{ name: "name", label: "Full name", required: true, auto: "name", value: user?.name }} /><Input f={{ name: "phone", label: "Mobile number", type: "tel", required: true, auto: "tel", value: user?.phone ?? "" }} /></div>
        </section>
        <section className="panel space-y-4"><h2 className="text-lg font-bold">Delivery address</h2>
          <Input f={{ name: "line1", label: "Address", required: true, auto: "address-line1", placeholder: "House or office number, street" }} /><Input f={{ name: "line2", label: "Area or landmark", auto: "address-line2" }} />
          <div className="grid gap-4 sm:grid-cols-3"><Input f={{ name: "city", label: "City", required: true, auto: "address-level2" }} /><div><label className="label" htmlFor="state">State</label><select id="state" required autoComplete="address-level1" value={state} onChange={(e) => setState(e.target.value)} className="field"><option value="">Choose</option>{STATES.map((s) => <option key={s}>{s}</option>)}</select></div><Input f={{ name: "pincode", label: "PIN code", required: true, auto: "postal-code" }} /></div>
          <Input f={{ name: "gstin", label: "GSTIN for business orders" }} /><Input f={{ name: "note", label: "Order note" }} />
        </section>
        <fieldset className="panel"><legend className="sr-only">Payment</legend><p className="mb-3 text-lg font-bold">Payment</p>
          {online && <Pay on={method === "razorpay"} set={() => setMethod("razorpay")} title="Pay online" text="UPI, cards, net banking and wallets through Razorpay" />}
          {payLater && <Pay on={method === "manual"} set={() => setMethod("manual")} title="Pay after design confirmation" text="We confirm your design first, then share payment details. Printing starts after payment." />}
          {!online && !payLater && <p className="text-sm text-red-700">Payments are being set up. Please contact us to order.</p>}
        </fieldset>
      </div>
      <aside className="h-fit rounded-2xl bg-mist/70 p-5 lg:sticky lg:top-36">
        <h2 className="mb-4 text-lg font-bold">Order summary</h2>
        <ul className="space-y-3 border-b border-navy/10 pb-4">{cart.lines.map((l) => <li key={l.id} className="flex gap-3 text-sm"><span className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-white">{l.image && <Image src={l.image} alt="" fill sizes="56px" className="object-cover" />}</span><span className="flex-1"><b>{l.name}</b><span className="block text-xs text-muted">{l.pieces} pieces</span>{l.problem && <span className="block text-xs font-semibold text-red-700">{l.problem}</span>}</span><b>{rupees(l.total)}</b></li>)}</ul>
        <div className="my-4 flex gap-2"><input aria-label="Coupon code" placeholder="Coupon code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className="field !py-2.5" /><button type="button" className="btn-line !min-h-0 !px-4 !py-2" onClick={() => setCoupon(coupon && coupon === code.trim() ? "" : code.trim())}>{coupon && coupon === code.trim() ? "Remove" : "Apply"}</button></div>
        <div aria-live="polite">{t && "couponError" in t && t.couponError && <p className="mb-3 text-sm font-semibold text-red-700">{t.couponError}</p>}{t && "error" in t && <p className="mb-3 text-sm font-semibold text-red-700">{t.error}</p>}
          {total && <dl className="space-y-2 text-sm"><R k="Subtotal" v={rupees(total.subtotal)} />{total.discount > 0 && <R k={`Discount (${total.coupon})`} v={`−${rupees(total.discount)}`} />}<R k={state ? "Shipping" : "Shipping (estimate)"} v={total.shipping ? rupees(total.shipping) : "Free"} /><div className="flex items-end justify-between border-t border-navy/10 pt-3 text-base font-bold"><dt>Total</dt><dd className="text-2xl font-extrabold">{rupees(total.total)}</dd></div></dl>}</div>
        {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
        <button disabled={busy || !total || cart.problem || (!online && !payLater)} className="btn-brand mt-5 w-full">{busy ? "Please wait…" : method === "razorpay" ? `Pay ${total ? rupees(total.total) : ""}` : "Place order"}</button>
        <p className="mt-3 text-center text-xs text-muted">By ordering you agree to our <a href="/terms-conditions" className="underline">Terms</a> and <a href="/cancellation-return-policy" className="underline">Return Policy</a>.</p>
      </aside>
    </form>
  );
}
const R = ({ k, v }: { k: string; v: string }) => <div className="flex justify-between"><dt className="text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>;
const Pay = ({ on, set, title, text }: { on: boolean; set: () => void; title: string; text: string }) => <label className={`mb-2 flex gap-3 rounded-xl border p-4 ${on ? "border-brand bg-peach" : "border-line"}`}><input type="radio" name="pay" checked={on} onChange={set} className="mt-1 size-4 accent-brand" /><span className="text-sm"><b className="block">{title}</b><span className="text-muted">{text}</span></span></label>;
