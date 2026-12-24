import Link from "next/link";
import { Tag, type Tone } from "@/components/admin-ui";
import { rupees } from "@/lib/format";
import type { orders, payments } from "@/lib/schema";
const STATE: Record<string, [Tone, string]> = { created: ["wait", "Started"], failed: ["bad", "Failed"], authorized: ["info", "On hold at the bank"], captured: ["good", "Paid"], refunded: ["plain", "Refunded"] };
const HOW: Record<string, string> = { upi: "UPI", card: "Card", netbanking: "Net banking", wallet: "Wallet", emi: "EMI", paylater: "Pay later" };
export const time = (d: Date) => d.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
export function PaymentTable({ rows, noOrder }: { noOrder?: boolean; rows: { p: typeof payments.$inferSelect; o: Pick<typeof orders.$inferSelect, "id" | "number" | "address"> }[] }) {
  return <div className="relative overflow-x-auto"><table className="whitespace-nowrap"><thead><tr>{["Payment", ...(noOrder ? [] : ["Order"]), "When", "How", "Status", "Amount"].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map(({ p, o }) => { const [tone, text] = p.refunded >= p.amount ? STATE.refunded : (STATE[p.status] ?? ["plain", p.status]); return <tr key={p.id}><td className="text-[13px]">{p.id}</td>{!noOrder && <td><Link href={`/admin/orders/${o.id}`} className="adm-open">{o.number}</Link><span className="block text-xs text-muted">{o.address.name}</span></td>}<td>{time(p.createdAt)}</td><td>{HOW[p.method] ?? (p.method || "Not chosen")}{p.detail && <span className="block text-xs text-muted">{p.detail}</span>}</td><td><Tag tone={tone}>{text}</Tag>{p.error && <span className="mt-1 block max-w-[260px] whitespace-normal text-xs text-red-700">{p.error}</span>}{p.refunded > 0 && p.refunded < p.amount && <span className="mt-1 block text-xs text-muted">{rupees(p.refunded)} given back</span>}</td><td className="font-bold">{rupees(p.amount)}</td></tr>; })}</tbody></table></div>;
}
