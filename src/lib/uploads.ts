import "server-only";
import { randomBytes } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { db } from "./db";
import { files } from "./schema";

const dir = () => path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR ?? "./uploads");
export const MAX_FILE = 10 * 1024 * 1024;
const starts = (b: Buffer, s: string, at = 0) => b.subarray(at, at + s.length).toString("latin1") === s;

/** Works out the type from the file's contents, not from the name or what the browser says. */
function sniff(b: Buffer, name: string): string | null {
  if (starts(b, "\x89PNG")) return "image/png";
  if (starts(b, "\xff\xd8\xff")) return "image/jpeg";
  if (starts(b, "RIFF") && starts(b, "WEBP", 8)) return "image/webp";
  if (starts(b, "RIFF") && /^CDR/.test(b.subarray(8, 11).toString("latin1"))) return "application/x-coreldraw";
  if (starts(b, "PK\x03\x04") && /\.cdr$/i.test(name)) return "application/x-coreldraw";
  if (starts(b, "%PDF")) return "application/pdf"; // also covers modern .ai files
  if (starts(b, "%!PS")) return "application/postscript";
  if (b.readUInt32BE(0) === 0x1a45dfa3) return "audio/webm";
  if (starts(b, "OggS")) return "audio/ogg";
  if (starts(b, "ftyp", 4)) return "audio/mp4";
  if (/\.svg$/i.test(name) && /<svg[\s>]/i.test(b.subarray(0, 4096).toString("utf8"))) return "image/svg+xml";
  return null;
}
export async function saveFile(f: File) {
  if (f.size < 12 || f.size > MAX_FILE) return { error: "Files must be under 10 MB." };
  const buf = Buffer.from(await f.arrayBuffer());
  const mime = sniff(buf, f.name);
  if (!mime) return { error: "Please upload a PNG, JPG, WEBP, PDF, SVG, AI, EPS or CDR file." };
  const id = randomBytes(16).toString("hex");
  await fs.mkdir(dir(), { recursive: true });
  await fs.writeFile(path.join(dir(), id), buf, { flag: "wx" });
  const name = f.name.replace(/[^\w.\- ()]+/g, "_").slice(-150) || "file";
  await db.insert(files).values({ id, name, mime, size: buf.length });
  return { id, name };
}
export const readFile = (id: string) => fs.readFile(path.join(dir(), id));

/** Product and blog pictures added in the admin. Kept with the uploads so a new deployment never removes them. */
export async function saveImage(f: File, size = 1200) {
  if (f.size > MAX_FILE) return { error: "Pictures must be under 10 MB." };
  const name = `${randomBytes(16).toString("hex")}.webp`;
  return (await storeImage(Buffer.from(await f.arrayBuffer()), name, size)) ? { url: `/images/${name}` } : { error: "Please choose a JPG, PNG or WEBP picture." };
}
/** Converts to WEBP and saves. False when the data is not a picture. */
export async function storeImage(data: Buffer, name: string, size = 1200) {
  const { default: sharp } = await import("sharp");
  const out = await sharp(data, { limitInputPixels: 60e6 }).rotate().resize(size, size, { fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer().catch(() => null);
  if (!out) return false;
  await fs.mkdir(path.join(dir(), "images"), { recursive: true });
  await fs.writeFile(path.join(dir(), "images", name), out);
  return true;
}
export const imageExists = (name: string) => fs.access(path.join(dir(), "images", name)).then(() => true, () => false);
export const readImage = (name: string) => fs.readFile(path.join(dir(), "images", name));
