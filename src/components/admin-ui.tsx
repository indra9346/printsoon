import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { STATUS } from "@/lib/config";
import type { orders, OrderStatus } from "@/lib/schema";

export function Head({ icon: I, title, children, action }: { icon: LucideIcon; title: React.ReactNode; children?: React.ReactNode; action?: React.ReactNode }) {
  return <div className="adm-head"><span className="adm-tile"><I className="size-6" /></span><div className="min-w-0 flex-1 basis-60"><h1 className="text-xl font-bold sm:text-2xl">{title}</h1>{children && <p className="mt-0.5 max-w-[72ch] text-sm text-ink">{children}</p>}</div>{action && <div className="flex flex-wrap gap-2">{action}</div>}</div>;
}
export type Tone = "good" | "wait" | "bad" | "info" | "plain";
export const Tag = ({ tone, children }: { tone: Tone; children: React.ReactNode }) => <span className={`adm-tag tag-${tone}`}>{children}</span>;
export const TONE: Record<OrderStatus, Tone> = { awaiting_payment: "wait", confirmed: "info", design_approval: "plain", printing: "plain", shipped: "info", delivered: "good", cancelled: "bad" };
export const StatusTag = ({ s }: { s: OrderStatus }) => <Tag tone={TONE[s]}>{STATUS[s]}</Tag>;
export const PaidTag = ({ o }: { o: Pick<typeof orders.$inferSelect, "paid" | "method" | "status"> }) => (o.paid ? <Tag tone="good">Paid</Tag> : o.status === "cancelled" ? <Tag tone="plain">Not paid</Tag> : o.method === "manual" ? <Tag tone="wait">Pay later</Tag> : <Tag tone="wait">Not completed</Tag>);
export function Tabs({ items, at }: { items: [href: string, label: string, n?: number][]; at: string }) {
  return <nav aria-label="Filter" className="adm-tabs">{items.map(([h, t, n]) => <Link key={h} href={h} aria-current={h === at ? "page" : undefined}>{t}{n !== undefined && <span className="ml-1.5 font-normal opacity-80">{n}</span>}</Link>)}</nav>;
}
export const Empty = ({ children }: { children: React.ReactNode }) => <p className="rounded-xl bg-(--tint) px-5 py-8 text-center text-sm">{children}</p>;
export function Pager({ page, more, link }: { page: number; more: boolean; link: (p: number) => string }) {
  if (page < 2 && !more) return null;
  return <div className="flex gap-3">{page > 1 && <Link className="btn-line" href={link(page - 1)}>Newer</Link>}{more && <Link className="btn-line" href={link(page + 1)}>Older</Link>}</div>;
}
/** A checkbox that looks like a switch. */
export const Toggle = ({ name, label, on, hint }: { name: string; label: string; on: boolean; hint?: string }) => <label className="relative flex items-center gap-3 text-sm font-semibold"><input type="checkbox" name={name} defaultChecked={on} className="absolute left-0 top-1/2 z-[1] h-[26px] w-[46px] -translate-y-1/2 cursor-pointer opacity-0" /><span aria-hidden className="adm-switch" /><span>{label}{hint && <span className="block text-xs font-normal text-muted">{hint}</span>}</span></label>;
