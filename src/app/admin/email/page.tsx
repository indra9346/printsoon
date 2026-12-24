import type { Metadata } from "next";
import { Mail } from "lucide-react";
import { forgetMailbox, saveMailbox } from "@/app/actions/site";
import { AForm, ConfirmButton } from "@/components/admin";
import { DoButton } from "@/components/admin-actions";
import { Head, Tag } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/auth";
import { mailbox } from "@/lib/mail";
import { getSettings } from "@/lib/queries";
export const metadata: Metadata = { title: "Email" };
export default async function Page() {
  await requireAdmin();
  const [m, s] = await Promise.all([mailbox(), getSettings()]);
  return <div className="space-y-6"><Head icon={Mail} title="Email" action={<Tag tone={m ? "good" : "wait"}>{m ? "On" : "Off"}</Tag>}>The mailbox this website sends from.</Head>
    <section className="panel space-y-4"><h2 className="text-lg font-bold">Mailbox</h2>{m?.from === "server" ? <p className="text-sm">Emails are sent from <b>{m.user}</b>, set on the server.</p> : <><p className="max-w-[72ch] text-sm">With a Hostinger mailbox, only the address and its password are needed. The password is stored encrypted and never shown again.</p><AForm action={saveMailbox}><div className="grid gap-4 sm:grid-cols-2"><div><label className="label" htmlFor="user">Email address</label><input id="user" name="user" type="email" defaultValue={m?.user} placeholder={s.email} autoComplete="off" className="field" /></div><div><label className="label" htmlFor="pass">Mailbox password</label><input id="pass" name="pass" type="password" autoComplete="new-password" placeholder={m ? "Leave empty to keep the saved one" : ""} className="field" /></div><div><label className="label" htmlFor="host">Mail server</label><input id="host" name="host" defaultValue={m?.host ?? "smtp.hostinger.com"} className="field" /></div><div><label className="label" htmlFor="port">Port</label><select id="port" name="port" defaultValue={m?.port ?? 465} className="field"><option value="465">465 (Hostinger)</option><option value="587">587</option></select></div></div></AForm></>}
      {m && <div className="flex flex-wrap items-start gap-3 border-t border-line pt-4"><DoButton what="mail" busy="Sending…">Send a test email to {s.email}</DoButton>{m.from === "admin" && <form action={forgetMailbox}><ConfirmButton text="Remove the mailbox? Customers then get no emails." className="btn-line">Remove mailbox</ConfirmButton></form>}</div>}</section>
    <section className="panel text-sm"><h2 className="mb-2 text-lg font-bold">What is sent</h2><ul className="list-disc space-y-1 pl-5"><li>To the customer: order received, every status change you choose to announce, and password links.</li><li>To {s.email}: every new order. Change this address in Shop settings.</li></ul></section></div>;
}
