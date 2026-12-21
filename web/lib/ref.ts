// PremSetu IDs: the short number every profile gets (PS10234), easy to say on the phone or print on a biodata.
// Pure functions: tested in tests/unit.

/** "PS10234" */
export function refText(n: number | null | undefined): string {
  return n ? `PS${n}` : "";
}

/** Reads what people type: "PS10234", "ps 10234", "PS-10234", "10234", or with Hindi digits. Null if it isn't one. */
export function parseRef(raw: unknown): number | null {
  if (typeof raw !== "string") return null;
  const s = raw
    .replace(/[\u0966-\u096F]/g, (d) => String(d.charCodeAt(0) - 0x0966))
    .trim()
    .toUpperCase()
    .replace(/[\s\-_.#:]/g, "")
    .replace(/^(PS|पीएस)/, "");
  if (!/^\d{4,9}$/.test(s)) return null;
  const n = Number(s);
  return n >= 1000 && n <= 2_000_000_000 ? n : null;
}
