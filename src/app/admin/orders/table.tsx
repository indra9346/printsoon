import Link from "next/link";
import { STATUS } from "@/lib/config";
import { day, rupees } from "@/lib/format";
import type { orders } from "@/lib/schema";
export function OrderTable({ rows }: { rows: (typeof orders.$inferSelect)[] }) {
  if (!rows.length) return <p className="py-6 text-sm text-muted">No orders yet.</p>;
  return <div className="overflow-x-auto"><table className="w-full whitespace-nowrap text-left text-sm"><thead><tr className="border-b border-line text-xs text-muted">{["Order", "Date", "Customer", "Status", "Payment", "Total"].map((h) => <th key={h} className="py-2 pr-4">{h}</th>)}</tr></thead><tbody>{rows.map((o) => <tr key={o.id} className="border-b border-line"><td className="py-3 pr-4"><Link href={`/admin/orders/${o.id}`} className="font-bold text-brand-dark underline">{o.number}</Link></td><td className="pr-4">{day(o.createdAt)}</td><td className="pr-4">{o.address.name}<span className="block text-xs text-muted">{o.phone}</span></td><td className="pr-4">{STATUS[o.status]}</td><td className="pr-4">{o.paid ? <b className="text-green-700">Paid</b> : o.method === "manual" ? "Pay later" : "Not completed"}</td><td className="font-bold">{rupees(o.total)}</td></tr>)}</tbody></table></div>;
}
