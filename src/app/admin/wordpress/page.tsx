import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, eq, isNotNull } from "drizzle-orm";
import { askWordPress, disconnect, saveSync } from "@/app/actions/wordpress";
import { AForm } from "@/components/admin";
import { Copy, RunButton, SyncButton } from "@/components/wordpress";
import { Plug } from "lucide-react";
import { Head, Tag } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/mail";
import { products } from "@/lib/schema";
import { canWrite, getLog, waiting } from "@/lib/wp-push";
import { getOptions, getState, webhookSecret, wpUrl } from "@/lib/sync";
const when = (s: string | null) => (s ? new Date(s).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) : "never");
const LINKS = [["Products", "edit.php?post_type=product"], ["Orders", "admin.php?page=wc-orders"], ["Categories", "edit-tags.php?taxonomy=product_cat&post_type=product"], ["Coupons", "edit.php?post_type=shop_coupon"], ["Payments", "admin.php?page=wc-settings&tab=checkout"], ["Customer emails", "admin.php?page=wc-settings&tab=email"], ["Webhooks", "admin.php?page=wc-settings&tab=advanced&section=webhooks"], ["Pictures", "upload.php"]];
export const metadata: Metadata = { title: "WordPress" };
export default async function Page({ searchParams }: { searchParams: Promise<{ success?: string }> }) {
  await requireAdmin();
  const wp = wpUrl();
  if (!wp) return <div className="panel space-y-3"><h1 className="text-2xl font-bold">WordPress</h1><p>WordPress is not connected. Set <b>WP_URL</b> to the address of your WordPress site and restart. It must be different from this website’s own address.</p><p>The shop works normally without it. Manage everything from this admin.</p></div>;
  const both = await canWrite(), { success } = await searchParams;
  const [s, o, secret, own, log, wait] = await Promise.all([getState(), getOptions(), webhookSecret(), db.select({ id: products.id, name: products.name }).from(products).where(and(isNotNull(products.wpId), eq(products.followWp, false))).orderBy(asc(products.name)), getLog(), waiting()]);
  const todo = [[wait.orders, "order"], [wait.products, "product"], [wait.coupons, "coupon"]].filter(([n]) => n).map(([n, t]) => `${n} ${t}${n === 1 ? "" : "s"}`).join(", ");
  // A run that never finished (for example the server restarted) must not block the button forever.
  const running = s.running && Date.now() - Date.parse(s.startedAt ?? "") < 15 * 60_000;
  const [hookAt, hookText] = (s.lastWebhook ?? "").split("|");
  return <div className="space-y-6"><Head icon={Plug} title="WordPress" action={<a href={`${wp}/wp-admin`} target="_blank" rel="noopener" className="btn-line">Open WordPress admin</a>}>{both ? "Both admins are linked with" : "Products, prices, stock, pictures and categories come from"} <a href={`${wp}/wp-admin`} className="underline">{new URL(wp).host}</a>{both ? ". Change a product, order status or coupon in either one and the other follows." : ". Nothing is written to WordPress until you connect it."}</Head>
    <section className="panel space-y-4"><h2 className="text-lg font-bold">Both directions: {both ? "on" : "off"}</h2>{both ? <><div className="flex flex-wrap gap-3"><RunButton what="connect" /><RunButton what="waiting" plain />{!process.env.WP_KEY && <form action={disconnect}><button className="btn-line">Disconnect</button></form>}</div><p className="text-sm">{todo ? `Waiting to be sent: ${todo}.` : "Nothing is waiting to be sent."} Anything WordPress misses is sent again every 5 minutes.</p><p className="text-sm text-muted">In WooCommerce → Settings → Emails, switch off the customer emails. This website already sends them, so customers would get everything twice.</p>{log.length > 0 && <ul className="divide-y divide-line text-sm">{log.map((x) => <li key={x.at + x.text} className={`py-2 ${x.ok ? "" : "text-red-700"}`}><span className="mr-2 text-muted">{when(x.at)}</span>{x.text}</li>)}</ul>}</> : <div className="space-y-3 text-sm"><p>Press the button. WordPress opens and asks you to approve <b>PrintSoon website</b>. Click <b>Approve</b> there and you come back here, connected. You do not need to copy any key.</p><p className="text-muted">After that, new orders with the customer’s name, address, phone and email are copied to WordPress. Orders placed in the WordPress shop during the last year come here too, and product, coupon and order changes go both ways.</p>{success === "0" && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-800">The connection was not approved. Nothing was changed.</p>}<form action={askWordPress}><button className="btn-brand">Connect to WordPress</button></form></div>}</section>
    <section className="panel space-y-4"><h2 className="text-lg font-bold">Full check</h2><SyncButton running={running} message={running ? s.message : `Last check: ${when(s.finishedAt)}. ${s.message}`} />
      {!running && s.problems.length > 0 && <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800"><b>Needs attention</b><ul className="mt-1 list-disc pl-5">{s.problems.map((x) => <li key={x}>{x}</li>)}</ul></div>}
      {!running && s.changes.length > 0 && <details open={s.changes.length <= 10}><summary className="label">What changed ({s.changes.length})</summary><ul className="list-disc space-y-1 pl-5 text-sm">{s.changes.map((x) => <li key={x}>{x}</li>)}</ul></details>}
      <AForm action={saveSync} className="flex flex-wrap items-end gap-3 border-t border-line pt-4"><div><label className="label" htmlFor="hours">Check by itself</label><select id="hours" name="hours" key={`${o.auto}${o.hours}`} defaultValue={o.auto ? o.hours : 0} className="field"><option value="1">Every hour</option><option value="6">Every 6 hours</option><option value="24">Once a day</option><option value="0">Off</option></select></div></AForm></section>
    <section className="panel space-y-4"><h2 className="text-lg font-bold">Instant updates</h2><p className="text-sm">{both ? "Connect both ways sets this up for you. To do it by hand:" : ""} In WordPress, open <b>WooCommerce → Settings → Advanced → Webhooks → Add webhook</b>. Set Status to <b>Active</b>, paste both values below, and save. Make one for each topic: <b>Product created</b>, <b>Product updated</b>, <b>Product deleted</b> and <b>Product restored</b>.</p>
      <Copy label="Delivery URL" value={`${siteUrl()}/api/wordpress`} /><Copy label="Secret" value={secret} secret />
      <p className="text-sm">{hookAt ? `Last instant update: ${when(hookAt)}. ${hookText}` : "No instant update received yet."}</p></section>
    <section className="panel"><h2 className="text-lg font-bold">Go straight to a place in WordPress</h2><ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{LINKS.map(([t, h]) => <li key={h}><a href={`${wp}/wp-admin/${h}`} target="_blank" rel="noopener" className="btn-line w-full !justify-start">{t}</a></li>)}</ul></section>
    <section className="panel"><h2 className="text-lg font-bold">Managed here ({own.length})</h2><p className="mt-1 text-sm text-muted">A product you edit in this admin stops following WordPress, so your change is not overwritten.{both ? " With both directions on, this list only holds products that could not be sent." : ""} Open it to choose which version to keep.</p>{own.length > 0 && <ul className="mt-3 space-y-1 text-sm">{own.map((p) => <li key={p.id}><Link href={`/admin/products/${p.id}`} className="font-semibold text-brand-dark underline">{p.name}</Link></li>)}</ul>}</section></div>;
}
