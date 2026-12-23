"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { products } from "@/lib/schema";
import { getState, setOptions, syncAll, syncProduct, wpUrl } from "@/lib/sync";
import { askUrl, forgetKey } from "@/lib/wp-key";
import { canWrite, connect, flush, pushProduct } from "@/lib/wp-push";
import type { FormState } from "./shop";

const off = { error: "The WordPress address is not set." };
/** Starts the full check and returns at once; the page shows its progress. */
export async function syncNow(): Promise<FormState> {
  await requireAdmin();
  if (!wpUrl()) return off;
  void syncAll().catch((e) => console.error("WordPress sync", e));
  for (let i = 0; i < 20 && !(await getState()).running; i++) await new Promise((ok) => setTimeout(ok, 100));
  revalidatePath("/admin/wordpress");
  return { ok: "Checking WordPress now." };
}
/** Opens WordPress, where the owner approves the connection. WordPress then sends the key to /api/wordpress/key. */
export async function askWordPress(): Promise<void> {
  await requireAdmin();
  if (wpUrl()) redirect(await askUrl());
}
export async function disconnect(): Promise<void> {
  await requireAdmin();
  await forgetKey();
  revalidatePath("/admin/wordpress");
}
/** Checks the key, makes the webhooks and sends everything that was waiting. */
export async function connectNow(): Promise<FormState> {
  await requireAdmin();
  const r = await connect();
  revalidatePath("/admin/wordpress");
  return r.ok ? { ok: r.message } : { error: r.message };
}
export async function sendWaiting(): Promise<FormState> {
  await requireAdmin();
  if (!(await canWrite())) return { error: "WordPress is not connected for sending." };
  await flush(true);
  revalidatePath("/admin/wordpress");
  return { ok: "Done. See the list below." };
}
/** Replaces WordPress's version of a product with this shop's version. */
export async function sendProduct(id: number): Promise<FormState> {
  await requireAdmin();
  if (!(await canWrite())) return { error: "WordPress is not connected for sending." };
  const r = await pushProduct(z.number().int().positive().parse(id), true);
  revalidatePath("/", "layout");
  return r.ok ? { ok: r.message } : { error: r.message };
}
export async function saveSync(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const hours = z.enum(["0", "1", "6", "24"]).parse(f.get("hours"));
  await setOptions({ auto: hours !== "0", hours: Number(hours) || 6 });
  revalidatePath("/admin/wordpress");
  return { ok: "Saved." };
}
/** Updates one product and waits for the result. With "follow", edits made in this admin are replaced by WordPress. */
export async function pullProduct(id: number, follow: boolean): Promise<FormState> {
  await requireAdmin();
  if (!wpUrl()) return off;
  const [p] = await db.select({ wpId: products.wpId, followWp: products.followWp }).from(products).where(eq(products.id, z.number().int().parse(id)));
  if (!p?.wpId) return { error: "This product is not from WordPress." };
  if (!p.followWp && !follow) return { error: "This product is managed here." };
  if (follow) await db.update(products).set({ followWp: true, wpHash: null, pushDue: false }).where(eq(products.id, id));
  const r = await syncProduct(p.wpId);
  if (!r.ok && !p.followWp) await db.update(products).set({ followWp: false }).where(eq(products.id, id));
  revalidatePath("/", "layout");
  return r.ok ? { ok: r.message } : { error: r.message };
}
