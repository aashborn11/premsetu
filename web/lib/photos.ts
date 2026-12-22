import "server-only";
import { stripMeta } from "./strip-meta";
import { imageSize, MAX_PIXELS, MAX_SIDE } from "./image-size";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { env, isDemo, writableDir } from "./env";

// Photos are private. Supabase mode: the private "photos" bucket, served through
// 60-second signed URLs. Local mode: files under .local-uploads/. Either way the
// only way to see a photo is /api/photo/<id>, which first asks the database
// (as the viewer) whether they may see that profile.

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const LOCAL_DIR = writableDir(".local-uploads");

/** Detect the real file type from its first bytes; never trust the file name or browser. */
export function sniffImage(buf: Buffer): { ext: "jpg" | "png" | "webp"; type: string } | null {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return { ext: "png", type: "image/png" };
  if (buf.length > 12 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP")
    return { ext: "webp", type: "image/webp" };
  return null;
}

async function storage() {
  const { createClient } = await import("@supabase/supabase-js");
  const e = env();
  return createClient(e.NEXT_PUBLIC_SUPABASE_URL!, e.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } }).storage.from("photos");
}

/** Stores the photo under the user's own folder. uid always comes from the session. */
export async function savePhoto(uid: string, buf: Buffer, kind_: "main" | "extra" = "main"): Promise<string | { error: string }> {
  if (buf.length > MAX_PHOTO_BYTES) return { error: "That photo is over 5 MB. Choose a smaller one." };
  const kind = sniffImage(buf);
  if (!kind) return { error: "Use a JPG, PNG or WebP photo." };
  const size = imageSize(buf);
  if (!size || !size.w || !size.h || size.w > MAX_SIDE || size.h > MAX_SIDE || size.w * size.h > MAX_PIXELS)
    return { error: "That picture is too big to show. Choose another photo." };
  // Hidden camera data (EXIF, GPS location, XMP) never reaches storage.
  buf = stripMeta(buf);
  const path = `${uid}/${kind_}-${Date.now()}.${kind.ext}`;
  if (env().PREMSETU_MODE === "supabase") {
    const { error } = await (await storage()).upload(path, buf, { contentType: kind.type, upsert: false });
    if (error) return { error: "The photo could not be saved. Please try again." };
  } else {
    await mkdir(join(LOCAL_DIR, uid), { recursive: true });
    await writeFile(join(LOCAL_DIR, path), buf);
  }
  return path;
}

/** Deletes a photo file, but only one in the owner's own folder (the database enforces the same rule). */
export async function deletePhoto(path: string, ownerId: string) {
  if (!path.startsWith(`${ownerId}/`)) return;
  if (env().PREMSETU_MODE === "supabase") {
    await (await storage()).remove([path]);
  } else {
    await rm(join(LOCAL_DIR, path), { force: true });
  }
}

/** The bytes themselves, never a link to another address. For the owner's own biodata picture: a browser refuses to
    export a canvas that holds a picture from another site, which is what a storage link is. */
export async function photoBytes(path: string): Promise<{ bytes: Buffer; type: string } | null> {
  if (env().PREMSETU_MODE !== "supabase") {
    const p = await readPhoto(path);
    return p && "bytes" in p ? p : null;
  }
  if (!PHOTO_PATH.test(path)) return null;
  const { data } = await (await storage()).download(path);
  if (!data) return null;
  const bytes = Buffer.from(await data.arrayBuffer());
  const kind = sniffImage(bytes);
  return kind ? { bytes, type: kind.type } : null;
}

const PHOTO_PATH = /^[0-9a-f-]{36}\/(main|extra)-\d+\.(jpg|png|webp)$/;

/** Returns either a short-lived URL to redirect to, or the bytes to send. */
export async function readPhoto(path: string): Promise<{ url: string } | { bytes: Buffer; type: string } | null> {
  if (!PHOTO_PATH.test(path)) return null;
  if (env().PREMSETU_MODE === "supabase") {
    const { data } = await (await storage()).createSignedUrl(path, 60);
    return data ? { url: data.signedUrl } : null;
  }
  // Demo site: the sample people's illustrated portraits ship with the app (supabase/demo-photos,
  // drawn by scripts/art/portraits.mjs). The database has already said this viewer may see them.
  const sample = isDemo() && /^(00000000-0000-4000-8000-0000000\d{5})\/main-1\.webp$/.exec(path);
  if (sample) {
    try {
      return { bytes: await readFile(join(process.cwd(), "supabase", "demo-photos", `${sample[1]}.webp`)), type: "image/webp" };
    } catch {
      return null;
    }
  }
  try {
    const bytes = await readFile(join(LOCAL_DIR, path));
    const kind = sniffImage(bytes);
    return kind ? { bytes, type: kind.type } : null;
  } catch {
    return null;
  }
}
