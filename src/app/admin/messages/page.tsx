import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { setMessage } from "@/app/actions/admin";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { day } from "@/lib/format";
import { messages } from "@/lib/schema";
export default async function Page({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  await requireAdmin();
  const done = (await searchParams).done === "1";
  const rows = await db.select().from(messages).where(eq(messages.done, done)).orderBy(desc(messages.id)).limit(200);
  return <div className="space-y-5"><h1 className="text-2xl font-bold">Messages and quotes</h1><p className="flex gap-4 text-sm font-semibold"><Link href="/admin/messages" className={done ? "underline" : ""}>New</Link><Link href="/admin/messages?done=1" className={done ? "" : "underline"}>Handled</Link></p><ul className="space-y-3">{rows.map((m) => <li key={m.id} className="panel text-sm leading-6"><p className="flex flex-wrap justify-between gap-2"><b>{m.kind === "quote" ? `Quote: ${m.product ?? "general"}` : "Message"}</b><span className="text-muted">{day(m.createdAt)}</span></p><p className="my-2 whitespace-pre-line">{m.body}</p><p>{m.name} · <a className="underline" href={`mailto:${m.email}`}>{m.email}</a>{m.phone && <> · <a className="underline" href={`https://wa.me/91${m.phone}`} target="_blank" rel="noopener">{m.phone}</a></>}</p><form action={setMessage} className="mt-3"><input type="hidden" name="id" value={m.id} /><button name="done" value={done ? "0" : "1"} className="font-semibold text-brand-dark underline">{done ? "Move back to new" : "Mark as handled"}</button></form></li>)}{!rows.length && <li className="panel text-muted">Nothing here.</li>}</ul></div>;
}
