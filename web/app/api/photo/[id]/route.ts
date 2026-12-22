import { NextResponse } from "next/server";
import { z } from "zod";
import { getUser } from "@/lib/auth";
import { photoPathFor } from "@/lib/data";
import { photoBytes, readPhoto } from "@/lib/photos";

// The only way to see a photo. The database (as the viewer) decides whether
// they may see this profile; only then is the file sent or a 60-second link made.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) return new NextResponse(null, { status: 404 });
  // ?p=<photo id> for one of the extra photos; none for the main photo.
  const p = new URL(req.url).searchParams.get("p");
  if (p !== null && !z.string().uuid().safeParse(p).success) return new NextResponse(null, { status: 404 });
  const user = await getUser();
  const path = await photoPathFor(user?.id ?? null, id, p ?? undefined);
  // A profile's photo always lives in its own folder; anything else is refused.
  if (!path || !path.startsWith(`${id}/`)) return new NextResponse(null, { status: 404 });
  // ?own=1: your own photo as bytes from this site, so the biodata picture can be drawn with it on your phone.
  const own = user?.id === id && new URL(req.url).searchParams.get("own") === "1";
  const photo = own ? await photoBytes(path) : await readPhoto(path);
  if (!photo) return new NextResponse(null, { status: 404 });
  // Same-origin only: another site cannot show a member's photo, even inside an <img>.
  const headers = { "cache-control": "private, max-age=300", "x-content-type-options": "nosniff", "cross-origin-resource-policy": "same-origin" };
  if ("url" in photo) return NextResponse.redirect(photo.url, {
    // The link lives for 60 seconds, so the browser must forget the redirect before that (it would open a dead link).
    headers: { ...headers, "cache-control": "private, max-age=45" },
  });
  return new NextResponse(new Uint8Array(photo.bytes), { headers: { ...headers, "content-type": photo.type } });
}
