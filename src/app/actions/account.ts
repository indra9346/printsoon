"use server";
import { and, eq, gt } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { endSession, requireUser, startSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { mailReady, send, siteUrl } from "@/lib/mail";
import { sessions, users } from "@/lib/schema";
import { allow, hashPassword, sha, token, verifyPassword } from "@/lib/security";
import type { FormState } from "./shop";

const BUSY = { error: "Too many attempts. Please wait 15 minutes and try again." };
const email = z.string().trim().toLowerCase().max(190).pipe(z.email("Enter a valid email address."));
const password = z.string().min(8, "Use at least 8 characters.").max(200);
const safeNext = (n: unknown) => (typeof n === "string" && /^\/(?![/\\])[\w\-/?=&]*$/.test(n) ? n : "/account");
const DUMMY = "00000000000000000000000000000000:" + "0".repeat(128);

export async function login(_: FormState, f: FormData): Promise<FormState> {
  const v = z.object({ email, password: z.string().min(1, "Enter your password.").max(200) }).safeParse(Object.fromEntries(f));
  if (!v.success) return { error: v.error.issues[0].message };
  if (!(await allow("login", 20, 15)) || !(await allow("login-email", 10, 15, v.data.email))) return BUSY;
  const [u] = await db.select().from(users).where(eq(users.email, v.data.email));
  const ok = await verifyPassword(v.data.password, u?.password ?? DUMMY);
  if (!u || !ok) return { error: "Wrong email or password." };
  await startSession(u.id);
  redirect(safeNext(f.get("next")));
}
export async function register(_: FormState, f: FormData): Promise<FormState> {
  if (f.get("website")) return { error: "Please try again." };
  if (!(await allow("register", 8, 60))) return BUSY;
  const v = z.object({ name: z.string().trim().min(2, "Enter your name.").max(120), email, password }).safeParse(Object.fromEntries(f));
  if (!v.success) return { error: v.error.issues[0].message };
  const [exists] = await db.select({ id: users.id }).from(users).where(eq(users.email, v.data.email));
  if (exists) return { error: "An account with this email already exists. Please log in." };
  const [{ insertId }] = await db.insert(users).values({ name: v.data.name, email: v.data.email, password: await hashPassword(v.data.password) });
  await startSession(insertId);
  redirect(safeNext(f.get("next")));
}
export async function logout() {
  await endSession();
  redirect("/");
}
export async function updateProfile(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  const v = z.object({ name: z.string().trim().min(2, "Enter your name.").max(120), phone: z.string().trim().max(20) }).safeParse(Object.fromEntries(f));
  if (!v.success) return { error: v.error.issues[0].message };
  await db.update(users).set({ name: v.data.name, phone: v.data.phone || null }).where(eq(users.id, u.id));
  return { ok: "Saved." };
}
export async function changePassword(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  if (!(await allow("change-password", 10, 15))) return BUSY;
  const v = password.safeParse(f.get("password"));
  if (!v.success) return { error: v.error.issues[0].message };
  const [row] = await db.select().from(users).where(eq(users.id, u.id));
  if (!(await verifyPassword(String(f.get("current") ?? ""), row.password))) return { error: "Your current password is wrong." };
  await db.update(users).set({ password: await hashPassword(v.data) }).where(eq(users.id, u.id));
  await db.delete(sessions).where(eq(sessions.userId, u.id)); // signs out every other device
  await startSession(u.id);
  return { ok: "Password changed." };
}
export async function requestReset(_: FormState, f: FormData): Promise<FormState> {
  if (!(await allow("reset", 6, 60))) return BUSY;
  const v = email.safeParse(f.get("email"));
  if (!v.success) return { error: v.error.issues[0].message };
  if (!(await mailReady())) return { error: "Password emails are not set up yet. Please contact us on WhatsApp." };
  const [u] = await db.select().from(users).where(eq(users.email, v.data));
  if (u) {
    const t = token();
    await db.delete(sessions).where(and(eq(sessions.userId, u.id), eq(sessions.kind, "reset")));
    await db.insert(sessions).values({ hash: sha(t), userId: u.id, kind: "reset", expiresAt: new Date(Date.now() + 3600e3) });
    await send(u.email, "Reset your PrintSoon password", ["Use this link within one hour to choose a new password.", "If you did not ask for this, ignore this email."], { label: "Choose a new password", url: `${siteUrl()}/account/reset?token=${t}` });
  }
  return { ok: "If that email has an account, a reset link is on its way." };
}
export async function resetPassword(_: FormState, f: FormData): Promise<FormState> {
  if (!(await allow("reset-use", 10, 60))) return BUSY;
  const v = password.safeParse(f.get("password"));
  if (!v.success) return { error: v.error.issues[0].message };
  const [s] = await db.select().from(sessions).where(and(eq(sessions.hash, sha(String(f.get("token") ?? ""))), eq(sessions.kind, "reset"), gt(sessions.expiresAt, new Date())));
  if (!s) return { error: "This link has expired. Please request a new one." };
  await db.update(users).set({ password: await hashPassword(v.data) }).where(eq(users.id, s.userId));
  await db.delete(sessions).where(eq(sessions.userId, s.userId));
  await startSession(s.userId);
  redirect("/account");
}
