// Shared by the server checks (lib/validation.ts) and the live warnings in the browser (no zod here).

const DEVANAGARI_DIGITS = /[०-९]/g;
const DIGIT_WORDS = new Set([
  "zero", "oh", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
  "शून्य", "एक", "दो", "तीन", "चार", "पांच", "पाँच", "छह", "छः", "सात", "आठ", "नौ",
  "ek", "do", "teen", "char", "paanch", "panch", "chhe", "che", "saat", "aath", "nau",
]);

/** True when text looks like it carries a phone number, email, link or social handle. */
export function hasContactDetails(text: string): boolean {
  const plain = text.replace(DEVANAGARI_DIGITS, (d) => String(d.charCodeAt(0) - 0x0966));
  const digits = plain.replace(/[\s\-().+_/*#·•|]/g, "");
  if (/\d{10,}/.test(digits)) return true;
  if (/[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(plain)) return true;
  if (/(^|\s)@[a-z0-9_.]{3,}/i.test(plain)) return true;
  if (/\b(whats\s?app|insta(gram)?|telegram|snapchat|facebook|signal)\b/i.test(plain)) return true;
  if (/\b(https?:\/\/|www\.)|\b(wa\.me|t\.me|fb\.com|instagram\.com|linkedin\.com|youtube\.com|bit\.ly)\b/i.test(plain)) return true;
  // A number spelled out word by word: "nine eight seven six five four three…" (7 or more in a row).
  let run = 0;
  for (const w of plain.toLowerCase().split(/[\s,.\-]+/)) {
    if (/^\d$/.test(w) || DIGIT_WORDS.has(w)) { if (++run >= 7) return true; } else if (w) run = 0;
  }
  return false;
}
