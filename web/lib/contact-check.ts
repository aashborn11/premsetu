// Shared by the server checks (lib/validation.ts) and the live warnings in the browser (no zod here).
/** True when text looks like it carries a phone number, email or social handle. */
export function hasContactDetails(text: string): boolean {
  const digits = text.replace(/[\s\-().+]/g, "");
  if (/\d{10,}/.test(digits)) return true;
  if (/[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(text)) return true;
  if (/(^|\s)@[a-z0-9_.]{3,}/i.test(text)) return true;
  if (/\b(whats\s?app|insta(gram)?|telegram|snapchat)\b/i.test(text)) return true;
  return false;
}
