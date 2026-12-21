import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { myDataExport } from "@/lib/data";

// "Download my data": a JSON file of everything we keep about the signed-in person.
// Same-origin GET with the session cookie; other sites cannot read the answer (no CORS).
export async function GET() {
  const user = await getUser();
  if (!user) return new NextResponse(null, { status: 401 });
  const data = await myDataExport(user.id, user.email);
  const day = new Date().toISOString().slice(0, 10);
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="premsetu-my-data-${day}.json"`,
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "cross-origin-resource-policy": "same-origin",
    },
  });
}
