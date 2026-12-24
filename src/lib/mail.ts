import "server-only";
import nodemailer from "nodemailer";
import { rupees } from "./format";
import type { orders } from "./schema";
import { openVault } from "./vault";

export type Mailbox = { host: string; port: number; user: string; pass: string };
/** The server settings win. Otherwise the mailbox typed in Admin > Email is used. */
export async function mailbox(): Promise<(Mailbox & { from: "server" | "admin" }) | null> {
  const { SMTP_HOST: host, SMTP_USER: user, SMTP_PASS: pass, SMTP_PORT } = process.env;
  if (host && user && pass) return { host, user, pass, port: Number(SMTP_PORT ?? 465), from: "server" };
  const m = await openVault<Mailbox>("mailbox");
  return m && { ...m, from: "admin" };
}
export const mailReady = async () => !!(await mailbox());
export const siteUrl = () => (process.env.SITE_URL ?? "http://localhost:3100").replace(/\/$/, "");
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Sends one email. A mail problem never breaks an order; it is logged instead. */
export async function send(to: string, subject: string, lines: string[], link?: { label: string; url: string }) {
  const box = await mailbox();
  if (!box) return false;
  try {
    const { port } = box;
    const t = nodemailer.createTransport({ host: box.host, port, secure: port === 465, auth: { user: box.user, pass: box.pass }, connectionTimeout: 10000 });
    await t.sendMail({
      from: `PrintSoon <${box.user}>`, to, subject, text: [...lines, link ? `${link.label}: ${link.url}` : ""].join("\n\n"),
      html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#3a1d5c"><h2>PrintSoon</h2>${lines.map((l) => `<p>${esc(l)}</p>`).join("")}${link ? `<p><a href="${esc(link.url)}" style="background:#c0006c;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;display:inline-block">${esc(link.label)}</a></p>` : ""}</div>`,
    });
    return true;
  } catch (e) {
    console.error("Email failed:", (e as Error).message);
    return false;
  }
}
export async function orderEmails(o: typeof orders.$inferSelect, shopEmail: string) {
  const link = { label: "View your order", url: `${siteUrl()}/order/${o.token}` };
  const pay = o.paid ? "Payment received." : "Our team will confirm your design and share payment details.";
  await Promise.all([
    send(o.email, `Order ${o.number} received`, [`Hi ${o.address.name},`, `Thank you for your order ${o.number} for ${rupees(o.total)}. ${pay}`], link),
    send(shopEmail, `New order ${o.number} (${rupees(o.total)})`, [`${o.address.name}, ${o.phone}`, pay], { label: "Open in admin", url: `${siteUrl()}/admin/orders/${o.id}` }),
  ]);
}
