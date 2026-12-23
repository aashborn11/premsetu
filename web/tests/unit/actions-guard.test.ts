import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

// Every server action can be called by anyone with a script, not only through our buttons. This test reads
// app/actions.ts and checks each exported action: who may call it, and what stops it being called in a loop.
// A new action must be added to one of the lists below, with its reason, or this test fails.
const src = readFileSync("app/actions.ts", "utf8");
const actions = new Map<string, string>();
for (const part of src.split(/\nexport async function /).slice(1)) {
  const name = part.slice(0, part.indexOf("("));
  const end = part.search(/\n(export |\/\/ ──)/);
  actions.set(name, end < 0 ? part : part.slice(0, end));
}

// Open to visitors on purpose, each for a reason.
const PUBLIC: Record<string, string> = {
  registerAction: "sign-up; limited per network",
  loginAction: "sign-in; failed tries limited per network and per account",
  forgotPasswordAction: "asks for a reset link; limited per network and per email",
  resetPasswordAction: "needs a single-use random token from the email",
  demoLoginAction: "works only on the demo site (demoSignIn refuses otherwise)",
  logoutAction: "only ends your own session",
  familyNameAction: "only sets this browser's own cookie, on the family pages",
  familyAnswerAction: "needs a member's private family link; limited per network, 12 family members per link",
  browseCountAction: "a count of live profiles; limited per network",
};

// Signed in, and with nothing that grows or costs much per call, or kept in check by the database
// (one row per pair, daily interest limit by plan, one open call-back), so no rate limit is needed.
const NO_LIMIT_NEEDED: Record<string, string> = {
  changePasswordAction: "wrong current passwords lock the account for 15 minutes",
  deleteAccountAction: "ends the account; needs the password",
  signOutOthersAction: "only ends your own other sessions",
  savePromptsAction: "three fixed slots",
  removeExtraPhotoAction: "only removes",
  removePhotoAction: "only removes",
  submitForReviewAction: "one status change",
  photoVisibilityAction: "one setting",
  emailPrefsAction: "one setting",
  viewPrefsAction: "one setting",
  hideProfileAction: "one row per pair",
  unhideProfileAction: "only removes",
  sendInterestAction: "daily limit by plan, checked by the database",
  savePrefsAction: "one row",
  quickPrefsAction: "one row",
  widenPrefsAction: "one row",
  toggleSavedAction: "one row per pair",
  blockAction: "one row per pair",
  unblockAction: "only removes",
  answerInterestAction: "one answer per interest",
  withdrawInterestAction: "only removes",
  startCheckoutAction: "sends you to the payment page; nothing is stored until payment",
  adminStatusAction: "team only",
  adminReportAction: "team only",
  adminUpiAction: "team only",
  adminCallbackAction: "team only",
  adminCheckAction: "team only",
  adminNoteAction: "team only",
  adminRemoveNoteAction: "team only",
  adminRecordPaymentAction: "team only",
  adminRefundAction: "team only",
  saveBirthAction: "one row",
  endFamilyLinkAction: "only removes",
};

const SIGNED_IN = /requireViewer\(|currentViewer\(|requireAdmin\(/;
const LIMITED = /takeRate\(|peekRate\(/;

test("every server action is listed with its reason", () => {
  const unknown = [...actions.keys()].filter((n) => !(n in PUBLIC) && !(n in NO_LIMIT_NEEDED) && !LIMITED.test(actions.get(n)!));
  assert.deepEqual(unknown, [], "new action: add a rate limit or list it here with the reason");
  for (const n of [...Object.keys(PUBLIC), ...Object.keys(NO_LIMIT_NEEDED)]) assert.ok(actions.has(n), `listed but gone: ${n}`);
});

test("every action that is not public checks who is signed in, and team actions check for the team", () => {
  for (const [name, body] of actions) {
    if (name in PUBLIC) continue;
    assert.match(body, SIGNED_IN, `${name} must check the session`);
    if (name.startsWith("admin")) assert.match(body, /requireAdmin\(/, `${name} must be team only`);
  }
});

test("every page of the admin panel asks for the team before anything else", () => {
  for (const f of readdirSync("app/admin", { recursive: true, encoding: "utf8" }).filter((n) => n.endsWith("page.tsx"))) {
    const src = readFileSync(`app/admin/${f}`, "utf8");
    if (f.startsWith("mfa")) continue; // the second sign-in step itself: it asks who you are, and shows nothing about anyone
    const body = src.slice(src.indexOf("export default async function"));
    assert.ok(body.indexOf("requireAdmin()") > 0 && body.indexOf("requireAdmin()") < body.search(/await (?!requireAdmin|Promise\.all\(\[requireAdmin)/), `${f} must check for the team first`);
  }
});

test("public actions that create or send something are rate limited", () => {
  for (const name of ["registerAction", "loginAction", "forgotPasswordAction", "browseCountAction"]) {
    assert.match(actions.get(name)!, LIMITED, `${name} needs a rate limit`);
  }
});

test("photo uploads, profile saves, reports, payment claims and call-backs are rate limited", () => {
  for (const name of ["uploadPhotoAction", "uploadExtraPhotoAction", "saveProfileAction", "reportAction", "claimUpiAction", "requestCallbackAction"]) {
    assert.match(actions.get(name)!, LIMITED, `${name} needs a rate limit`);
  }
});
