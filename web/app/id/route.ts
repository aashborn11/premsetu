import { NextResponse, type NextRequest } from "next/server";
import { currentViewer } from "@/lib/session";
import { profileIdByRef } from "@/lib/data";
import { parseRef } from "@/lib/ref";
import { clientIp, takeRate } from "@/lib/rate";

// "Open a PremSetu ID": /id?q=PS10234 goes to that profile, if the reader may see it.
// Otherwise back to Browse with a short note. Same rules as Browse: only approved, unblocked profiles.
export async function GET(req: NextRequest) {
  // Same generous network limit as the live counts: stops scripts walking through every ID.
  if (!(await takeRate("countIp", await clientIp()))) return NextResponse.redirect(new URL("/browse?noid=busy", req.nextUrl.origin), 303);
  const ref = parseRef(req.nextUrl.searchParams.get("q"));
  const id = ref ? await profileIdByRef(await currentViewer(), ref) : null;
  const to = id ? `/p/${id}` : `/browse?noid=${ref ? "1" : "bad"}`;
  return NextResponse.redirect(new URL(to, req.nextUrl.origin), 303);
}
