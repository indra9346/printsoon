import { z } from "zod";
import { takeKey } from "@/lib/wp-key";
import { connect } from "@/lib/wp-push";
import { wpUrl } from "@/lib/sync";

const KEY = z.object({ user_id: z.string().min(20).max(200), consumer_key: z.string().regex(/^ck_\w{1,100}$/), consumer_secret: z.string().regex(/^cs_\w{1,100}$/), key_permissions: z.literal("read_write") });
/** WordPress sends the new key here after the owner clicks Approve. If this does not answer 200, WordPress deletes the key again. */
export async function POST(req: Request) {
  if (!wpUrl()) return new Response("Not connected", { status: 404 });
  const body = await req.text();
  let d: unknown = null;
  try { d = body.length < 5000 ? JSON.parse(body) : null; } catch { /* refused below */ }
  const v = KEY.safeParse(d);
  if (!v.success || !(await takeKey(v.data.user_id, { key: v.data.consumer_key, secret: v.data.consumer_secret }))) return new Response("Refused", { status: 403 });
  void connect().catch((e) => console.error("WordPress connect", e));
  return Response.json({ ok: true });
}
