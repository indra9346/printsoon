import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { siteUrl } from "./mail";
import { settings } from "./schema";
import { sha, token } from "./security";
import { wpUrl } from "./sync";

/*
 The WooCommerce key. It comes from the server settings (WP_KEY, WP_SECRET) or from the Approve page of WordPress,
 which sends it straight to this server. Then it is stored encrypted, so a copy of the database alone does not give it away.
*/
type Key = { key: string; secret: string };
const lock = () => createHash("sha256").update(`wp-key:${process.env.DATABASE_URL}`).digest();
const row = async (name: string) => (await db.select().from(settings).where(eq(settings.name, name)))[0]?.value as Record<string, string> | undefined;
const put = (name: string, value: unknown) => db.insert(settings).values({ name, value }).onDuplicateKeyUpdate({ set: { value } });

export async function wpKey(): Promise<Key | null> {
  const base = wpUrl();
  if (!base) return null;
  if (process.env.WP_KEY && process.env.WP_SECRET) return { key: process.env.WP_KEY, secret: process.env.WP_SECRET };
  const r = await row("wp_key");
  // A key belongs to one WordPress; it is never sent to another address.
  if (!r || r.site !== base) return null;
  try {
    const d = createDecipheriv("aes-256-gcm", lock(), Buffer.from(r.iv, "base64"));
    d.setAuthTag(Buffer.from(r.tag, "base64"));
    return JSON.parse(d.update(r.data, "base64", "utf8") + d.final("utf8")) as Key;
  } catch { return null; } // The database password was changed: approve once more.
}
async function save(k: Key) {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", lock(), iv);
  const data = c.update(JSON.stringify(k), "utf8", "base64") + c.final("base64");
  await put("wp_key", { site: wpUrl(), iv: iv.toString("base64"), tag: c.getAuthTag().toString("base64"), data });
}
export const forgetKey = () => db.delete(settings).where(eq(settings.name, "wp_key"));

/** The WordPress page where the shop owner approves the connection. The code in it works once, for 15 minutes. */
export async function askUrl() {
  const code = token();
  await put("wp_ask", { hash: sha(code), until: new Date(Date.now() + 15 * 60_000).toISOString() });
  const q = new URLSearchParams({ app_name: "PrintSoon website", scope: "read_write", user_id: code, return_url: `${siteUrl()}/admin/wordpress`, callback_url: `${siteUrl()}/api/wordpress/key` });
  return `${wpUrl()}/wc-auth/v1/authorize?${q}`;
}
/** Takes the key WordPress sends after Approve. Only a fresh code from askUrl and a key that really works are accepted. */
export async function takeKey(code: string, k: Key): Promise<boolean> {
  const a = await row("wp_ask");
  const want = Buffer.from(a?.hash ?? ""), got = Buffer.from(sha(code));
  if (!a || Date.parse(a.until) < Date.now() || want.length !== got.length || !timingSafeEqual(want, got)) return false;
  const r = await fetch(`${wpUrl()}/wp-json/wc/v3/webhooks?per_page=1`, { cache: "no-store", redirect: "error", headers: { authorization: `Basic ${Buffer.from(`${k.key}:${k.secret}`).toString("base64")}` }, signal: AbortSignal.timeout(30_000) }).catch(() => null);
  if (!r?.ok) { console.error("WordPress key check failed", r?.status ?? "no answer"); return false; }
  await save(k);
  await db.delete(settings).where(eq(settings.name, "wp_ask"));
  return true;
}
