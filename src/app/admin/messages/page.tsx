import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { setMessage } from "@/app/actions/admin";
import { MessageSquare } from "lucide-react";
import { Empty, Head, Tabs, Tag } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { day } from "@/lib/format";
import { messages } from "@/lib/schema";
export const metadata: Metadata = { title: "Messages" };
export default async function Page({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  await requireAdmin();
  const done = (await searchParams).done === "1";
  const rows = await db.select().from(messages).where(eq(messages.done, done)).orderBy(desc(messages.id)).limit(200);
  const P = "btn-line !min-h-9 !px-3 !py-1 !text-[13px]";
  return <div className="space-y-5"><Head icon={MessageSquare} title="Messages and quotes">What visitors wrote through the contact and quote forms.</Head>
    <Tabs at={done ? "/admin/messages?done=1" : "/admin/messages"} items={[["/admin/messages", "New"], ["/admin/messages?done=1", "Handled"]]} />
    {rows.length ? <ul className="space-y-3">{rows.map((m) => <li key={m.id} className="panel text-sm leading-6"><p className="flex flex-wrap items-center gap-x-3 gap-y-1"><Tag tone={m.kind === "quote" ? "info" : "plain"}>{m.kind === "quote" ? "Quote" : "Message"}</Tag><b className="text-base">{m.name}</b>{m.product && <span>{m.product}</span>}<span className="ml-auto text-muted">{day(m.createdAt)}</span></p><p className="my-3 max-w-[75ch] whitespace-pre-line">{m.body}</p><div className="flex flex-wrap items-center gap-2"><a className={P} href={`mailto:${m.email}`}>Email {m.email}</a>{m.phone && <a className={P} href={`https://wa.me/91${m.phone}`} target="_blank" rel="noopener">WhatsApp {m.phone}</a>}<form action={setMessage} className="ml-auto"><input type="hidden" name="id" value={m.id} /><button name="done" value={done ? "0" : "1"} className="btn-navy !min-h-9 !px-4 !py-1 !text-[13px]">{done ? "Move back to new" : "Mark as handled"}</button></form></div></li>)}</ul> : <Empty>{done ? "Nothing handled yet." : "No new messages. You have answered everyone."}</Empty>}</div>;
}
