import { VOTER } from "./family";

/** Who is answering on this browser: a random key and the name they gave ("Mummy"). Used on /f pages only. */
export const FAMILY_COOKIE = "ps_family";
const KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export function readFamilyCookie(jar: { get(name: string): { value: string } | undefined }): { key: string; name: string } | null {
  const raw = jar.get(FAMILY_COOKIE)?.value ?? "";
  const at = raw.indexOf(":"), key = raw.slice(0, at), name = raw.slice(at + 1);
  return KEY.test(key) && VOTER.test(name) ? { key, name } : null;
}
