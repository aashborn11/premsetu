import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { env } from "./env";
import { levelOf, type SignInLevel } from "./sign-in-level";

/** Supabase mode: the client that acts for the browser making this request (its sign-in cookies). */
export async function supabase() {
  const store = await cookies();
  const e = env();
  return createServerClient(e.NEXT_PUBLIC_SUPABASE_URL!, e.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Called from a Server Component: cookies are read-only there. proxy.ts refreshes them.
        }
      },
    },
  });
}

/**
 * Whether this person's sign-in has passed the second step (aal2) or only the password (aal1). The person's id has
 * already come from getUser(), which checks the same token with Supabase. Anything unclear counts as password only.
 */
export async function signInLevel(userId: string): Promise<SignInLevel> {
  try {
    const { data } = await (await supabase()).auth.getSession();
    return levelOf(data.session?.access_token, userId);
  } catch {
    return "aal1";
  }
}
