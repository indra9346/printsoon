import { eq } from "drizzle-orm";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { files } from "@/lib/schema";
import { readFile } from "@/lib/uploads";
/** Customer files. Admin only, always downloaded and never displayed as a page. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  if ((await currentUser())?.role !== "admin") return new Response("Not found", { status: 404 });
  const { id } = await params;
  const [f] = /^[a-f0-9]{32}$/.test(id) ? await db.select().from(files).where(eq(files.id, id)) : [];
  const body = f && (await readFile(id).catch(() => null));
  if (!body) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(body), { headers: { "content-type": "application/octet-stream", "content-disposition": `attachment; filename="${f.name.replace(/"/g, "")}"`, "x-content-type-options": "nosniff", "cache-control": "private, no-store" } });
}
