export type SignInLevel = "aal1" | "aal2";

/** The sign-in level written in a Supabase access token, for this person only. No token, another person's token or
 *  anything unreadable is "aal1" (password only), which the database never treats as the team. */
export function levelOf(token: string | null | undefined, userId: string): SignInLevel {
  try {
    const claims = JSON.parse(Buffer.from(token!.split(".")[1]!, "base64url").toString("utf8")) as { sub?: string; aal?: string };
    return claims.sub === userId && claims.aal === "aal2" ? "aal2" : "aal1";
  } catch {
    return "aal1";
  }
}
