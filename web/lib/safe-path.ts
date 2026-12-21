/**
 * A return address after login, a language switch or an email link: only a path on this site.
 * Browsers drop tabs and line breaks inside addresses, and read "\" like "/", so "/\t/evil.com"
 * or "/\evil.com" would turn into "//evil.com" (another website). Anything with those characters,
 * or anything that resolves to another origin, falls back.
 */
export function safePath(raw: unknown, fallback = "/"): string {
  const s = typeof raw === "string" ? raw : "";
  if (!s.startsWith("/") || s.length > 2000) return fallback;
  if (/[\u0000-\u0020\u007f\\]/.test(s)) return fallback;
  if (s.startsWith("//")) return fallback;
  try {
    const base = "https://premsetu.invalid";
    const u = new URL(s, base);
    if (u.origin !== base) return fallback;
    return u.pathname + u.search + u.hash;
  } catch {
    return fallback;
  }
}
