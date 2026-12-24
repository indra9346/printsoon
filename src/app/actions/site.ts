"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { HOME, PM_SECTIONS, SECTIONS, type FieldDef, type ListKey, type SectionKey } from "@/lib/home-data";
import { mailbox, send, type Mailbox } from "@/lib/mail";
import { refreshPayments } from "@/lib/orders";
import { clearCache, getHome, getSettings } from "@/lib/queries";
import { razorpay, rzpKeys } from "@/lib/razorpay";
import { products, settings } from "@/lib/schema";
import { emptyVault, toVault } from "@/lib/vault";
import type { FormState } from "./shop";

const put = async (name: string, value: unknown) => { await db.insert(settings).values({ name, value }).onDuplicateKeyUpdate({ set: { value } }); await clearCache(); revalidatePath("/", "layout"); };
const bad = (e: z.ZodError): FormState => ({ error: e.issues[0]?.message ?? "Please check the form." });

/* ---------- Front page ---------- */
const rule = (f: FieldDef, need: boolean) => {
  if (f.type === "image" || f.type === "wide") return z.string().regex(/^\/(media|images|brand|home)\/[\w./-]+$/, `Choose a ${f.label.toLowerCase()} for every line.`).refine((s) => !s.includes(".."));
  if (f.type === "link") return z.string().trim().max(300).regex(/^(\/(?!\/)|https:\/\/)\S*$/, "Every line needs an address that starts with / or https://.");
  const t = z.string().trim().max(1500);
  return need ? t.min(1, `Fill in “${f.label}” on every line.`) : t;
};
export async function saveSection(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const key = String(f.get("key")) as ListKey;
  const s = SECTIONS[key as SectionKey]?.fields ? SECTIONS[key as SectionKey] : PM_SECTIONS.find((x) => x.key === key);
  if (!s?.fields) return { error: "This part cannot be changed." };
  let raw: unknown;
  try { raw = JSON.parse(String(f.get("rows"))); } catch { return { error: "Please check the list." }; }
  const v = z.array(z.object(Object.fromEntries(s.fields.map((x) => [x.key, rule(x, true)])))).max(s.max ?? 20).safeParse(raw);
  if (!v.success) return bad(v.error);
  const rows = v.data as Record<string, string>[];
  if (s.fields.some((x) => x.type === "product")) {
    const have = new Set((await db.select({ slug: products.slug }).from(products).where(eq(products.published, true))).map((p) => p.slug));
    const missing = rows.find((r) => !have.has(r.slug));
    if (missing) return { error: `No visible product has the address “${missing.slug}”.` };
  }
  await clearCache(); // Start from the newest version, also when another copy of the site saved it.
  const h = await getHome(), title = z.string().trim().max(120).safeParse(f.get("title") ?? "");
  await put("home", { ...h, [key]: rows, ...(f.has("title") && title.success ? { titles: { ...h.titles, [key]: title.data || HOME.titles[key] } } : {}) });
  return { ok: "Saved. The front page shows it now." };
}
/** Shows, hides or moves one part of the front page. */
export async function arrange(key: SectionKey, what: "show" | "hide" | "up" | "down"): Promise<FormState> {
  await requireAdmin();
  if (!(key in SECTIONS)) return { error: "This part cannot be changed." };
  await clearCache();
  const h = await getHome(), order = [...h.order], i = order.indexOf(key), to = what === "up" ? i - 1 : i + 1;
  if ((what === "up" || what === "down") && order[to]) [order[i], order[to]] = [order[to], order[i]];
  await put("home", { ...h, order, hidden: what === "hide" ? [...new Set([...h.hidden, key])] : what === "show" ? h.hidden.filter((k) => k !== key) : h.hidden });
  return null;
}
/** Puts one part back to the text and pictures the website started with. */
export async function resetSection(key: ListKey): Promise<FormState> {
  await requireAdmin();
  if (!(key in HOME)) return { error: "This part cannot be changed." };
  await clearCache();
  const h = await getHome();
  await put("home", { ...h, [key]: HOME[key], titles: { ...h.titles, ...(HOME.titles[key] ? { [key]: HOME.titles[key] } : {}) } });
  return null;
}

/* ---------- Products: quick switches in the list. They exist only here, so WordPress is not touched. ---------- */
export async function quickProduct(id: number, what: "published" | "best", value: number): Promise<FormState> {
  await requireAdmin();
  const v = z.object({ id: z.number().int().positive(), value: z.number().int().min(0).max(1000000) }).safeParse({ id, value });
  if (!v.success) return { error: "Use a whole number from 0." };
  await db.update(products).set(what === "published" ? { published: v.data.value === 1 } : { bestSeller: v.data.value }).where(eq(products.id, v.data.id));
  await clearCache();
  revalidatePath("/", "layout");
  return null;
}

/* ---------- Razorpay ---------- */
export async function saveRazorpay(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  if ((await rzpKeys())?.from === "server") return { error: "The keys are set on the server. Change them there." };
  const v = z.object({ id: z.string().trim().regex(/^rzp_(test|live)_\w{8,40}$/, "The Key ID starts with rzp_live_ or rzp_test_."), secret: z.string().trim().min(10, "Paste the Key Secret.").max(100) }).safeParse({ id: f.get("keyId"), secret: f.get("keySecret") });
  if (!v.success) return bad(v.error);
  const r = await razorpay("payments?count=1", undefined, v.data).catch(() => null);
  if (!r) return { error: "Razorpay did not answer. Please try again in a minute." };
  if (!r.ok) return { error: r.status === 401 ? "Razorpay does not accept this pair. Copy the Key ID and Key Secret again." : `Razorpay answered with an error (${r.status}). Please try again.` };
  await toVault("rzp_keys", v.data);
  revalidatePath("/", "layout");
  return { ok: v.data.id.startsWith("rzp_test_") ? "Connected in test mode. No real money moves." : "Connected. Customers can pay online now." };
}
export async function forgetRazorpay() {
  await requireAdmin();
  await emptyVault("rzp_keys");
  revalidatePath("/", "layout");
}
export async function checkRazorpay(): Promise<FormState> {
  await requireAdmin();
  const r = await refreshPayments();
  revalidatePath("/admin", "layout");
  return "error" in r ? r : { ok: "Up to date with Razorpay." };
}

/* ---------- Email ---------- */
export async function saveMailbox(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const now = await mailbox();
  if (now?.from === "server") return { error: "The mailbox is set on the server. Change it there." };
  const v = z.object({ host: z.string().trim().toLowerCase().regex(/^[a-z0-9-]+(\.[a-z0-9-]+)+$/, "Enter the mail server, for example smtp.hostinger.com."), port: z.coerce.number().refine((n) => n === 465 || n === 587, "The port is 465 or 587."), user: z.email("Enter the full email address."), pass: z.string().max(200) }).safeParse(Object.fromEntries(f));
  if (!v.success) return bad(v.error);
  const pass = v.data.pass || (now?.user === v.data.user && now.host === v.data.host ? now.pass : "");
  if (!pass) return { error: "Enter the mailbox password." };
  await toVault("mailbox", { ...v.data, pass } satisfies Mailbox);
  revalidatePath("/admin", "layout");
  return { ok: "Saved. Send a test email to check it." };
}
export async function forgetMailbox() {
  await requireAdmin();
  await emptyVault("mailbox");
  revalidatePath("/admin", "layout");
}
export async function testMail(): Promise<FormState> {
  await requireAdmin();
  const to = (await getSettings()).email;
  return (await send(to, "Test email from your PrintSoon website", ["This is a test. Emails from your website work."])) ? { ok: `Sent to ${to}. Check that inbox.` } : { error: "The email could not be sent. Check the mail server, address and password." };
}
