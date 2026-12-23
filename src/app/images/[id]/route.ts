import { readImage } from "@/lib/uploads";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const b = /^[a-f0-9]{32}\.webp$/.test(id) ? await readImage(id).catch(() => null) : null;
  return b ? new Response(new Uint8Array(b), { headers: { "content-type": "image/webp", "cache-control": "public, max-age=31536000, immutable" } }) : new Response("Not found", { status: 404 });
}
