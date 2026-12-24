import Link from "next/link";
import { Empty, PaidTag, StatusTag, Tag } from "@/components/admin-ui";
import { day, rupees } from "@/lib/format";
import type { orders } from "@/lib/schema";
export function OrderTable({ rows }: { rows: (typeof orders.$inferSelect)[] }) {
  if (!rows.length) return <Empty>No orders here yet. New orders appear by themselves.</Empty>;
  return <div className="relative overflow-x-auto"><table className="whitespace-nowrap"><thead><tr>{["Order", "Date", "Customer", "Status", "Payment", "Total"].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((o) => <tr key={o.id}><td><Link href={`/admin/orders/${o.id}`} className="adm-open">{o.number}</Link>{o.source === "wordpress" && <span className="ml-2"><Tag tone="plain">WordPress</Tag></span>}</td><td>{day(o.createdAt)}</td><td>{o.address.name}<span className="block text-xs text-muted">{o.phone}</span></td><td><StatusTag s={o.status} /></td><td><PaidTag o={o} /></td><td className="font-bold">{rupees(o.total)}</td></tr>)}</tbody></table></div>;
}
