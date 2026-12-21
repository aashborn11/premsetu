// Which strings each client component needs. Kept apart from the components so server pages can pick
// them (a "use client" file's exports are not plain values on the server). Type-only import: no dictionary.
import type { Key } from "./i18n-dict";

export const LANG_SWITCH_KEYS = ["nav.switch", "nav.switchLabel"] as const satisfies readonly Key[];
export const VIEW_TOGGLE_KEYS = ["vw.prev", "vw.next", "vw.label", "vw.grid", "vw.one"] as const satisfies readonly Key[];
export const WA_OPENER_KEYS = ["wa.hello", "wa.family", "wa.call", "wa.label", "wo.label", "wo.hello", "wo.family", "wo.call"] as const satisfies readonly Key[];
export const NOTE_KEYS = ["pn.title", "pn.hint", "pn.text", "pn.filter", "pn.all", "pn.family", "pn.ask", "pn.call", "pn.maybe"] as const satisfies readonly Key[];
export const RECENT_KEYS = ["me.recent", "me.recentClear"] as const satisfies readonly Key[];
export const REPORT_KEYS = ["p.report", "p.reportWhat", "p.reportPh", "common.sending", "p.reportSend"] as const satisfies readonly Key[];
export const UPI_KEYS = ["mem.utr", "mem.utrHint", "common.sending", "mem.utrSend"] as const satisfies readonly Key[];
export const HIDE_KEYS = ["hd.notNow", "hd.label", "hd.done", "hd.undo", "hd.back", "hd.count1", "hd.countN", "hd.show", "hd.hideAgain", "hd.reset"] as const satisfies readonly Key[];
export const PASSWORD_KEYS = ["pw.digit", "pw.hide", "pw.len", "pw.lower", "pw.notCommon", "pw.show", "pw.upper"] as const satisfies readonly Key[];
export const LOGIN_KEYS = ["fp.link", "login.email", "login.new", "login.password", "login.pending", "login.submit", "reg.title", ...PASSWORD_KEYS] as const satisfies readonly Key[];
export const FORGOT_KEYS = ["common.sending", "fp.spam", "fp.submit", "login.email"] as const satisfies readonly Key[];
export const RESET_KEYS = ["common.saving", "rp.new", "rp.submit", ...PASSWORD_KEYS] as const satisfies readonly Key[];
export const GUNA_CALC_KEYS = ["gc.bride", "gc.date", "gc.empty", "gc.example", "gc.groom", "gc.shareText", "gc.time", "gc.timeHint", "gm.all", "gm.bhakoot", "gm.good", "gm.low", "gm.nadi", "gm.ok", "gm.score", "gm.title", "share.btn", "share.copied", "share.wa"] as const satisfies readonly Key[];
export const REGISTER_KEYS = [
  "nav.login", "reg.ageIs", "reg.back", "reg.bride", "reg.day", "reg.dob", "reg.dobHint", "reg.email", "reg.fillStep", "reg.for",
  "reg.groom", "reg.have", "reg.man", "reg.managedBy", "reg.managedHint", "reg.month", "reg.name", "reg.nameSelf", "reg.next",
  "reg.password", "reg.passwordHint", "reg.pending", "reg.phone", "reg.phoneHint", "reg.seeking", "reg.stepOf", "reg.submit",
  "reg.woman", "reg.year", "err.date", "err.men", "err.women", "reg.consent2", "reg.step1", "reg.step2", "reg.consent1a", "reg.consent1b", "reg.consent1c", "reg.consent1d", "reg.consent1e",
  "mb.self", "mb.parent", "mb.sibling", "mb.relative", "mb.friend",
  "month.1", "month.2", "month.3", "month.4", "month.5", "month.6", "month.7", "month.8", "month.9", "month.10", "month.11", "month.12",
  ...PASSWORD_KEYS,
] as const satisfies readonly Key[];
export const BIRTH_KEYS = ["common.sending", "kd.place", "kd.placeHint", "kd.private", "kd.save", "kd.time", "kd.timeUnknown"] as const satisfies readonly Key[];
/** Jyotish Baba uses many strings with built keys (questions, errors), so it gets every "bb." string. */
export const BABA_PREFIXES = ["bb."] as const;
export const BABA_EXTRA = ["ls.listen", "ls.stop", "nav.membership"] as const satisfies readonly Key[];
