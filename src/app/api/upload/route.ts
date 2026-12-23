import { allow } from "@/lib/security";
import { MAX_FILE, saveFile } from "@/lib/uploads";
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || new URL(origin).host !== host) return Response.json({ error: "Not allowed." }, { status: 403 });
  if (!(await allow("upload", 30, 30))) return Response.json({ error: "Too many uploads. Please try again later." }, { status: 429 });
  if (Number(req.headers.get("content-length") ?? Infinity) > MAX_FILE + 10_000) return Response.json({ error: "Files must be under 10 MB." }, { status: 413 });
  const f = (await req.formData().catch(() => null))?.get("file");
  if (!(f instanceof File)) return Response.json({ error: "Choose a file." }, { status: 400 });
  const r = await saveFile(f);
  return Response.json(r, { status: "error" in r ? 400 : 200 });
}
