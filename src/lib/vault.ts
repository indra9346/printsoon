import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { settings } from "./schema";

/** Keys typed in the admin (Razorpay, mailbox). Stored encrypted, so a copy of the database alone does not give them away. */
const lock = (name: string) => createHash("sha256").update(`${name}:${process.env.DATABASE_URL}`).digest();
export async function openVault<T>(name: string): Promise<T | null> {
  const r = (await db.select().from(settings).where(eq(settings.name, name)))[0]?.value as { iv: string; tag: string; data: string } | undefined;
  if (!r) return null;
  try {
    const d = createDecipheriv("aes-256-gcm", lock(name), Buffer.from(r.iv, "base64"));
    d.setAuthTag(Buffer.from(r.tag, "base64"));
    return JSON.parse(d.update(r.data, "base64", "utf8") + d.final("utf8")) as T;
  } catch { return null; } // The database password was changed: the key has to be typed once more.
}
export async function toVault(name: string, v: unknown) {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", lock(name), iv);
  const data = c.update(JSON.stringify(v), "utf8", "base64") + c.final("base64");
  const value = { iv: iv.toString("base64"), tag: c.getAuthTag().toString("base64"), data };
  await db.insert(settings).values({ name, value }).onDuplicateKeyUpdate({ set: { value } });
}
export const emptyVault = (name: string) => db.delete(settings).where(eq(settings.name, name));
