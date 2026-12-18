import { readFile } from "node:fs/promises";
import { join } from "node:path";

// The PremSetu emblem and full logo as data URIs for generated images (next/og can't fetch /public at build).
export async function brandArt() {
  const read = async (f: string) => `data:image/png;base64,${(await readFile(join(process.cwd(), "public", "brand", f))).toString("base64")}`;
  const [emblem, logo] = await Promise.all([read("emblem.png"), read("logo.png")]);
  return { emblem, logo };
}
