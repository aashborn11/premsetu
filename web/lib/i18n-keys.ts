// Which strings each client component needs. Kept apart from the components so server pages can pick
// them (a "use client" file's exports are not plain values on the server). Type-only import: no dictionary.
import type { Key } from "./i18n-dict";

export const LANG_SWITCH_KEYS = ["nav.switch", "nav.switchLabel"] as const satisfies readonly Key[];
export const VIEW_TOGGLE_KEYS = ["vw.prev", "vw.next", "vw.label", "vw.grid", "vw.one"] as const satisfies readonly Key[];
export const WA_OPENER_KEYS = ["wa.hello", "wa.family", "wa.call", "wa.label", "wo.label", "wo.hello", "wo.family", "wo.call"] as const satisfies readonly Key[];
export const NOTE_KEYS = ["pn.title", "pn.hint", "pn.text", "pn.filter", "pn.all", "pn.family", "pn.ask", "pn.call", "pn.maybe"] as const satisfies readonly Key[];
export const RECENT_KEYS = ["me.recent", "me.recentClear"] as const satisfies readonly Key[];
export const REPORT_KEYS = ["p.report", "p.reportWhat", "p.reportPh", "p.reportMore", "p.reportBlock", "common.sending", "p.reportSend", "rk.fake", "rk.money", "rk.rude", "rk.wrong", "rk.married", "rk.other"] as const satisfies readonly Key[];
export const PAY_KEYS = ["pay.go", "pay.opening", "pay.noLoad", "pay.noOpen"] as const satisfies readonly Key[];
export const UPI_KEYS = ["mem.utr", "mem.utrHint", "common.sending", "mem.utrSend"] as const satisfies readonly Key[];
export const HIDE_KEYS = ["hd.notNow", "hd.label", "hd.done", "hd.undo", "hd.back", "hd.count1", "hd.countN", "hd.show", "hd.hideAgain", "hd.reset", "hd.aside"] as const satisfies readonly Key[];
export const PASSWORD_KEYS = ["pw.digit", "pw.hide", "pw.len", "pw.lower", "pw.notCommon", "pw.show", "pw.upper"] as const satisfies readonly Key[];
export const LOGIN_KEYS = ["fp.link", "login.email", "login.new", "login.password", "login.pending", "login.submit", "reg.title", ...PASSWORD_KEYS] as const satisfies readonly Key[];
export const MAIL_SENT_KEYS = ["fp.spam", "ms.title", "ms.wrong"] as const satisfies readonly Key[];
export const FORGOT_KEYS = ["common.sending", "fp.submit", "login.email", ...MAIL_SENT_KEYS] as const satisfies readonly Key[];
export const RESET_KEYS = ["common.saving", "rp.new", "rp.submit", ...PASSWORD_KEYS] as const satisfies readonly Key[];
export const GUNA_CALC_KEYS = ["gc.bride", "gc.date", "gc.empty", "gc.example", "gc.groom", "gc.shareText", "gc.time", "gc.timeHint", "gm.all", "gm.bhakoot", "gm.good", "gm.low", "gm.nadi", "gm.ok", "gm.score", "gm.title", "reg.day", "reg.month", "reg.year", "month.1", "month.2", "month.3", "month.4", "month.5", "month.6", "month.7", "month.8", "month.9", "month.10", "month.11", "month.12", "share.btn", "share.copied", "share.wa"] as const satisfies readonly Key[];
export const REGISTER_KEYS = [
  "nav.login", "reg.ageIs", "reg.back", "reg.bride", "reg.day", "reg.dob", "reg.dobHint", "reg.email", "reg.fillStep", "reg.for",
  "reg.groom", "reg.have", "reg.man", "reg.gender", "reg.managedHint", "reg.month", "reg.name", "reg.nameSelf", "reg.next",
  "reg.password", "reg.passwordHint", "reg.pending", "reg.phone", "reg.phoneHint", "reg.seeking", "reg.stepOf", "reg.submit",
  "reg.woman", "reg.year", "err.date", "err.men", "err.women", "reg.consent2", "reg.step1", "reg.step2", "reg.consent1a", "reg.consent1b", "reg.consent1c", "reg.consent1d", "reg.consent1e",
  "who.self", "who.son", "who.daughter", "who.brother", "who.sister", "who.relative", "who.friend",
  "month.1", "month.2", "month.3", "month.4", "month.5", "month.6", "month.7", "month.8", "month.9", "month.10", "month.11", "month.12",
  ...PASSWORD_KEYS, ...MAIL_SENT_KEYS,
] as const satisfies readonly Key[];
export const BIRTH_KEYS = ["common.sending", "kd.place", "kd.placeHint", "kd.private", "kd.save", "kd.time", "kd.timeUnknown"] as const satisfies readonly Key[];
/** Jyotish Baba uses many strings with built keys (questions, errors), so it gets every "bb." string. */
export const BABA_PREFIXES = ["bb."] as const;
export const BABA_EXTRA = ["ls.listen", "ls.stop", "nav.membership"] as const satisfies readonly Key[];
/** Edit profile: fixed strings, plus every option label (religion, marital, diet, created by, prompt questions). */
export const EDIT_PREFIXES = ["rel.", "opt.", "mb.", "pq.", "hb.", "mv."] as const;
export const EDIT_KEYS = ["browse.state", "common.remove", "common.removing", "common.saving", "crop.another", "crop.area", "crop.drag", "crop.zoom", "ed.ab1", "ed.ab2", "ed.ab3", "ed.ab4", "ed.abf1", "ed.abf2", "ed.abf3", "ed.abf4", "ed.aboutFor", "ed.aboutHint", "ed.aboutPh", "ed.aboutStart", "ed.aboutYou", "ed.addMore", "ed.addPhoto", "ed.basics", "ed.brothers", "ed.changePhoto", "ed.check", "ed.chooseState", "ed.chosen", "ed.city", "ed.community", "ed.communityHint", "ed.createdBy", "ed.drinks", "ed.drinksMe", "ed.edu", "ed.eduPh", "ed.eduWork", "ed.fatherPh", "ed.fatherWork", "ed.fullName", "ed.habits", "gs.height", "gs.heightPick", "p.ftIn", "ed.income", "ed.incomeHint", "ed.moreFull", "ed.motherPh", "ed.motherWork", "ed.moves", "ed.movesMe", "ed.newPhoto", "ed.noSay", "ed.notSet", "ed.phone", "ed.phoneHint", "ed.photoHint", "ed.pick", "ed.pickOr", "ed.relFam", "ed.removePhoto", "ed.save", "ed.sisters", "ed.smokes", "ed.smokesMe", "ed.unsaved", "ed.upload", "ed.uploadMore", "ed.uploading", "ed.where", "ed.workPh", "err.contact", "p.diet", "p.drinks", "p.family", "p.manglik", "p.marital", "p.religion", "p.smokes", "p.tongue", "p.work", "pq.answer", "pq.answerPh", "pq.question", "pq.save", "pq.slot"] as const satisfies readonly Key[];
/** The guided first profile (/me/start): its own words, plus the ones it shares with the editor. */
export const START_PREFIXES = ["rel.", "opt.", "hb.", "mv."] as const;
export const START_KEYS = ["gs.height", "gs.heightPick", "gs.married", "gs.community", "gs.communityHint", "gs.stateFilled", "gs.income", "gs.incomeHint", "gs.draft", "gs.drafted", "gs.skip", "gs.save", "gs.next",
  "browse.state", "common.removing", "common.saving", "crop.another", "crop.area", "crop.drag", "crop.zoom", "ed.ab1", "ed.ab3", "ed.ab4", "ed.abf3", "ed.abf4", "ed.aboutHint", "ed.aboutPh", "ed.aboutStart", "ed.aboutYou",
  "ed.addPhoto", "ed.brothers", "ed.changePhoto", "ed.chooseState", "ed.chosen", "ed.city", "ed.drinks", "ed.drinksMe", "ed.edu", "ed.fatherPh", "ed.fatherWork", "ed.motherPh", "ed.motherWork", "ed.moves", "ed.movesMe", "ed.newPhoto",
  "ed.photoHint", "ed.pick", "ed.pickOr", "ed.removePhoto", "ed.sisters", "ed.smokes", "ed.smokesMe", "ed.upload", "ed.uploading", "ed.workPh", "err.contact", "p.diet", "p.family", "p.ftIn", "p.religion", "p.tongue", "p.work"] as const satisfies readonly Key[];
export const PREFS_PREFIXES = ["rel.", "opt."] as const;
export const PREFS_KEYS = ["browse.any", "browse.minHeight", "common.saving", "ed.unsaved", "err.ages", "pr.age", "pr.anywhere", "pr.fit0", "pr.fit1", "pr.fitCheck", "pr.fitN", "pr.from", "pr.marital", "pr.more", "pr.noManglik", "pr.vegOnly", "pr.onceMember", "pr.quickAge", "pr.religion", "pr.save", "pr.state1", "pr.stateN", "pr.to", "pr.where", "p.ftIn", "browse.community", "browse.communityPh"] as const satisfies readonly Key[];
export const DELETE_KEYS = ["ac.deleteBtn", "ac.deleting", "ac.type", "cp.current"] as const satisfies readonly Key[];
export const CHANGE_PW_KEYS = ["common.saving", "cp.current", "cp.submit", "rp.new", ...PASSWORD_KEYS] as const satisfies readonly Key[];

/** "Ask Baba about this match" on the Guna Milan card. */
export const MATCH_BABA_KEYS = ["gb.ask", "gb.title", "gb.note", "bb.writing", "bb.daily", "bb.slow", "bb.soon", "bb.error", "gm.addMine", "ls.listen", "ls.stop", "nav.membership"] as const satisfies readonly Key[];

/** "Sign out on other phones" on the account page. */
export const SIGN_OUT_OTHERS_KEYS = ["so.btn", "so.hint", "common.saving"] as const satisfies readonly Key[];

/** The example profile on the home page. */
export const EXAMPLE_KEYS = ["st.stepsCta", "ex.title", "ex.tag", "ex.alt", "ex.name", "ex.place", "ex.facts", "ex.guna", "ex.q", "ex.a", "ex.send", "ex.waiting", "ex.yes", "ex.again", "ex.s1t", "ex.s1b", "ex.s2t", "ex.s2b", "ex.s3t", "ex.s3b"] as const satisfies readonly Key[];
