// Pay by UPI directly. Pure helpers (tested in tests/unit): the upi:// link that UPI apps
// open with the amount filled in, and the UTR check. The QR code is the same link.

/** NPCI UPI deep link. Amount in rupees with two decimals; `tn` is the note the payee sees. */
export function upiLink(o: { upiId: string; payee: string; amountPaise: number; note: string }): string {
  const q = new URLSearchParams({
    pa: o.upiId,
    pn: o.payee,
    am: (o.amountPaise / 100).toFixed(2),
    cu: "INR",
    tn: o.note.slice(0, 50),
  });
  // UPI apps expect %20, not "+", for spaces.
  return `upi://pay?${q.toString().replace(/\+/g, "%20")}`;
}

/** A UTR is 12 digits. People paste it with spaces or a "UTR:" label, so keep only digits. */
export function cleanUtr(raw: string): string | null {
  const d = raw.replace(/\D/g, "");
  return /^[0-9]{12}$/.test(d) ? d : null;
}

/** Short, readable reference shown in the payee's bank app: "PremSetu 4F2A9C". */
export function upiNote(userId: string): string {
  return `PremSetu ${userId.replace(/-/g, "").slice(0, 6).toUpperCase()}`;
}
