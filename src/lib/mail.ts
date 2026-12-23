import "server-only";
import nodemailer from "nodemailer";
import { rupees } from "./format";
import type { orders } from "./schema";

export const mailReady = () => !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
export const siteUrl = () => (process.env.SITE_URL ?? "http://localhost:3100").replace(/\/$/, "");
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Sends one email. A mail problem never breaks an order; it is logged instead. */
export async function send(to: string, subject: string, lines: string[], link?: { label: string; url: string }) {
  if (!mailReady()) return false;
  try {
    const port = Number(process.env.SMTP_PORT ?? 465);
    const t = nodemailer.createTransport({ host: process.env.SMTP_HOST, port, secure: port === 465, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }, connectionTimeout: 10000 });
    await t.sendMail({
      from: `PrintSoon <${process.env.SMTP_USER}>`, to, subject, text: [...lines, link ? `${link.label}: ${link.url}` : ""].join("\n\n"),
      html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#12294D"><h2>PrintSoon</h2>${lines.map((l) => `<p>${esc(l)}</p>`).join("")}${link ? `<p><a href="${esc(link.url)}" style="background:#D6431A;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;display:inline-block">${esc(link.label)}</a></p>` : ""}</div>`,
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
