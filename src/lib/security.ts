import "server-only";
import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";

export const token = () => randomBytes(32).toString("hex");
export const sha = (s: string) => createHash("sha256").update(s).digest("hex");

const derive = (pw: string, salt: string) => new Promise<Buffer>((ok, no) => scrypt(pw, salt, 64, (e, k) => (e ? no(e) : ok(k))));
export async function hashPassword(pw: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await derive(pw, salt)).toString("hex")}`;
}
export async function verifyPassword(pw: string, stored: string) {
  const [salt, key] = stored.split(":");
  const want = Buffer.from(key ?? "", "hex");
  const got = await derive(pw, salt);
  return want.length === got.length && timingSafeEqual(want, got);
}
export function hmacMatches(data: string, secret: string, signature: string) {
  const want = Buffer.from(createHmac("sha256", secret).update(data).digest("hex"));
  const got = Buffer.from(signature);
  return want.length === got.length && timingSafeEqual(want, got);
}

const hits = new Map<string, { n: number; until: number }>();
/** True while the caller is under the limit. Counts per visitor address, in memory. */
export async function allow(action: string, max: number, minutes: number, extra = "") {
  const h = await headers();
  // The last entry is the one added by the hosting proxy; earlier ones can be forged by the visitor.
  const ip = h.get("x-forwarded-for")?.split(",").at(-1)?.trim() || h.get("x-real-ip") || "local";
  const key = `${action}:${extra || ip}`;
  const now = Date.now();
  if (hits.size > 20000) for (const [k, v] of hits) if (v.until < now) hits.delete(k);
  const e = hits.get(key);
  if (!e || e.until < now) {
    hits.set(key, { n: 1, until: now + minutes * 60_000 });
    return true;
  }
  return ++e.n <= max;
}
