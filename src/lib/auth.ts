import "server-only";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "./db";
import { sessions, users } from "./schema";
import { sha, token } from "./security";

const NAME = "ps_session";
const DAYS = 30;
export const cookieOptions = { httpOnly: true, sameSite: "lax" as const, secure: (process.env.SITE_URL ?? "").startsWith("https"), path: "/" };

export async function startSession(userId: number) {
  const t = token();
  await db.insert(sessions).values({ hash: sha(t), userId, kind: "login", expiresAt: new Date(Date.now() + DAYS * 864e5) });
  (await cookies()).set(NAME, t, { ...cookieOptions, maxAge: DAYS * 86400 });
}
export async function endSession() {
  const jar = await cookies();
  const t = jar.get(NAME)?.value;
  if (t) await db.delete(sessions).where(eq(sessions.hash, sha(t)));
  jar.delete(NAME);
}
export const currentUser = cache(async () => {
  const t = (await cookies()).get(NAME)?.value;
  if (!t) return null;
  const [u] = await db.select({ id: users.id, email: users.email, name: users.name, phone: users.phone, role: users.role }).from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.hash, sha(t)), eq(sessions.kind, "login"), gt(sessions.expiresAt, new Date())));
  return u ?? null;
});
export async function requireUser() {
  return (await currentUser()) ?? redirect("/account/login");
}
export async function requireAdmin() {
  const u = await currentUser();
  if (u?.role !== "admin") redirect("/account/login?next=/admin");
  return u;
}
