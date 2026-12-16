import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getUser, mfaState } from "./auth";
import { getViewer, type Viewer } from "./data";

/** The signed-in viewer (with membership and admin flags), once per request. */
export const currentViewer = cache(async (): Promise<Viewer | null> => {
  const user = await getUser();
  return user ? getViewer(user) : null;
});

export async function requireViewer(next = "/me"): Promise<Viewer> {
  const v = await currentViewer();
  if (!v) redirect(`/login?next=${encodeURIComponent(next)}`);
  return v;
}

/**
 * Admin = listed in admin_users (decided by the database, never a cookie) AND,
 * on Supabase, signed in with a second factor (AAL2) in this session.
 */
export async function requireAdmin(): Promise<Viewer> {
  const v = await requireViewer("/admin");
  if (!v.isAdmin) redirect("/me");
  const mfa = await mfaState();
  if (mfa.mode === "supabase" && mfa.level !== "aal2") redirect("/admin/mfa");
  return v;
}
