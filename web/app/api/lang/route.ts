import { NextResponse, type NextRequest } from "next/server";

/** Only same-site paths, so `back` can never send someone to another website. */
function safeBack(raw: FormDataEntryValue | null) {
  const s = typeof raw === "string" ? raw : "";
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/\\") ? s : "/";
}

/**
 * हिंदी / English switch. A plain form post instead of a server action, so it
 * keeps working on a page that was opened before a new version went live.
 */
export async function POST(req: NextRequest) {
  const fd = await req.formData();
  const lang = fd.get("lang") === "hi" ? "hi" : "en";
  const res = NextResponse.redirect(new URL(safeBack(fd.get("back")), req.url), 303);
  res.cookies.set("lang", lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", httpOnly: true });
  return res;
}
