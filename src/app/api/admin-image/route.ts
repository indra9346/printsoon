import { currentUser } from "@/lib/auth";
import { saveImage } from "@/lib/uploads";
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || new URL(origin).host !== host || (await currentUser())?.role !== "admin") return Response.json({ error: "Not allowed." }, { status: 403 });
  const f = (await req.formData().catch(() => null))?.get("file");
  return Response.json(f instanceof File ? await saveImage(f, new URL(req.url).searchParams.has("wide") ? 1920 : 1200) : { error: "Choose a picture." });
}
