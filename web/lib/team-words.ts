import { BUSINESS } from "./business";
// Words the team reads in /admin. English only, like the rest of the panel.

/** What the team checks by hand. The list is repeated in migration 20261231000027. */
export const CHECKS = ["id", "address", "photo", "call", "visit"] as const;
export type CheckKind = (typeof CHECKS)[number];
export const CHECK_NAME: Record<CheckKind, string> = {
  id: "Government ID seen", address: "Address proof seen", photo: "Live photo matches the ID", call: "Spoke to the family", visit: "Home visit",
};
/** The ones the site promises for every profile. The home visit is only for families who ask. */
export const NEEDED_CHECKS: CheckKind[] = BUSINESS.idChecks ? ["id", "address", "photo", "call"] : [];

export const GROUPS = [
  ["all", "Everyone"], ["new", "New this week"], ["waiting", "Waiting for review"], ["live", "Live"], ["unfinished", "Not finished"],
  ["paid", "Paid, not sent in"], ["unchecked", "Live, checks missing"], ["noplan", "Live, no plan"], ["ending", "Plan ends in 14 days"], ["sathi", "Setu Sathi"], ["hidden", "Hidden"],
] as const;
export type Group = (typeof GROUPS)[number][0];
/** One line on what each list is for. */
export const GROUP_HINT: Partial<Record<Group, string>> = {
  unfinished: "They signed up but have not sent the profile in. A call often helps.",
  paid: "They paid the registration fee but have not sent the profile in. Call these first.",
  unchecked: "The site says every profile is checked. These are live without all four ticks.",
  noplan: "Live, but cannot send interest yet.",
  ending: "Soonest first. They also get an email a week before.",
  sathi: "Families who pay for a helper from the team.",
};

export const PRODUCT_NAME: Record<string, string> = { registration: "Registration", silver: "Silver", gold: "Gold", setu_sathi: "Setu Sathi", member: "Membership (old)" };
export const STATUS: Record<string, [string, string]> = {
  draft: ["Not finished", "badge-muted"], pending_review: ["To review", "badge-warn"], approved: ["Live", "badge-ok"], hidden: ["Hidden", "badge-muted"],
};
export const PROVIDER_NAME: Record<string, string> = { upi: "UPI direct", office: "By hand", mock: "Test gateway", cashfree: "Cashfree" };

/** The log in words. An action that is not listed shows as it is stored. */
const ACTION: Record<string, string> = {
  "account.created": "Signed up", "payment.completed": "Payment went through", "payment.upi_confirmed": "UPI payment confirmed", "payment.upi_refused": "UPI payment refused",
  "payment.by_hand": "Payment recorded by hand", "payment.refunded": "Refund recorded", "callback.asked": "Asked for a call back", "callback.done": "Called back",
  "check.done": "Check ticked", "check.undone": "Check unticked", "note.added": "Note added", "note.removed": "Note removed",
  "report.resolved_hidden": "Report closed, profile hidden", "report.dismissed": "Report dismissed",
};
export function logText(action: string, detail: Record<string, unknown> | null): { title: string; more: string } {
  const d = detail ?? {};
  const note = typeof d.note === "string" && d.note ? d.note : "";
  const product = typeof d.product === "string" ? PRODUCT_NAME[d.product] ?? d.product : "";
  const rupees = typeof d.rupees === "number" ? `₹${d.rupees.toLocaleString("en-IN")}` : "";
  if (action === "profile.status") {
    const s = String(d.status ?? "");
    return { title: s === "approved" ? "Profile made live" : s === "hidden" ? "Profile hidden" : s === "draft" ? "Sent back to edit" : `Profile: ${s}`, more: note };
  }
  if (action.startsWith("check.")) return { title: ACTION[action]!, more: CHECK_NAME[d.check as CheckKind] ?? "" };
  const known = ACTION[action];
  if (known) return { title: known, more: [product, rupees, note].filter(Boolean).join(" · ") };
  return { title: action, more: Object.entries(d).filter(([, x]) => x !== null && x !== "").map(([k, x]) => `${k.replace(/_/g, " ")}: ${typeof x === "object" ? JSON.stringify(x) : String(x)}`).join(" · ") };
}

export const teamWhen = (s: string) => new Date(s).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
export const teamDay = (s: string) => new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
