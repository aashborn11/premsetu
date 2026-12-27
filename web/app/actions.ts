"use server";

import { rememberDemoSaved } from "@/lib/demo-shortlist";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { notifyCallbackSafely, notifyMemberSafely, notifyReviewSafely, notifySafely, notifySecuritySafely, notifyTeamSafely, notifyUpiClaimSafely } from "@/lib/notify";
import { randomUUID } from "node:crypto";
import { env } from "@/lib/env";
import { cleanUtr } from "@/lib/upi";
import { WIDEN_KINDS, widen, type WidenKind } from "@/lib/widen";
import { z } from "zod";
import { changePassword, confirmPassword, deleteAccount, signOutOthers, demoSignIn, requestPasswordReset, resetPassword, signIn, signOut, signUp } from "@/lib/auth";
import { sendMail } from "@/lib/mail";
import { REVIEW_REASONS } from "@/lib/review";
import { buildExistingAccountMail, buildResetMail } from "@/lib/mail-text";
import {
  addCallback, adminCallbackDone, dbSavedIds, setHideViews, adminResolveReport, adminReview, answerInterest, blockProfile, createProfile, getMyProfile, missingFields,
  reportProfile, savePrefs, getPrefs, countForPrefs, browse, sendInterest, setMyPhotoPath, setMyStatus, setPhotoVisibility, setEmailPrefs,
  addExtraPhoto, removeExtraPhoto, recordUpiClaim, adminReviewUpi, myExtraPaths, extraPhotos, MAX_EXTRA_PHOTOS, setSaved, unblockProfile, updateMyProfile, withdrawInterest, setMyPrompts,
} from "@/lib/data";
import { deletePhoto, savePhoto } from "@/lib/photos";
import { clientIp, peekRate, takeRate } from "@/lib/rate";
import { isProduct, isLowerPlan, pricePaise, type PlanId } from "@/lib/plans";
import { adminAddNote, adminPerson, adminRecordPayment, adminRefund, adminRemoveNote, adminSetCheck } from "@/lib/team";
import { CHECKS } from "@/lib/team-words";
import { saveMyBirth } from "@/lib/astro/store";
import { cityById } from "@/lib/astro/cities";
import { ANSWERS, castFamilyVote, endFamilyLink, openFamilyLink, TOKEN, VOTER } from "@/lib/family";
import { FAMILY_COOKIE, readFamilyCookie } from "@/lib/family-cookie";
import { cookies } from "next/headers";
import { gatewayEnabled, startMembershipCheckout } from "@/lib/payments";
import { currentViewer, requireAdmin, requireViewer } from "@/lib/session";
import { getLang } from "@/lib/i18n";
import { localise } from "@/lib/i18n-dict";
import { browseSchema, fieldErrors, interestNoteSchema, loginSchema, password, prefsSchema, profileSchema, promptsSchema, registerSchema, reportSchema } from "@/lib/validation";
import { safePath } from "@/lib/safe-path";
import { isStep, nextStep, profileValues, STEP_FIELDS, STEP_NEEDS } from "@/lib/start-steps";
import { stateOf } from "@/lib/words";

// Every action: validate with Zod, take the user id from the session (never from
// the form), and let the database's own rules have the final say.

export type FormState = { errors?: Record<string, string>; message?: string; ok?: boolean; values?: Record<string, string> };

const uuid = z.string().uuid();

/** Puts messages and field errors into the reader's language. */
async function out(s: FormState): Promise<FormState> {
  const lang = await getLang();
  if (lang === "en") return s;
  const errors = s.errors && Object.fromEntries(Object.entries(s.errors).map(([k, m]) => [k, localise(lang, m)]));
  return { ...s, errors, message: s.message && localise(lang, s.message) };
}
const values = (fd: FormData) =>
  Object.fromEntries([...fd.entries()].filter(([k, v]) => typeof v === "string" && !/password/i.test(k))) as Record<string, string>;

/** Only same-site paths, so ?next= can never send someone to another website. */
function safeNext(raw: FormDataEntryValue | null, fallback: string) {
  return safePath(raw, fallback);
}

// ── Accounts ────────────────────────────────────────────────────────────────
export async function registerAction(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return out({ errors: fieldErrors(parsed.error), values: values(fd) });
  const d = parsed.data;
  if (!(await takeRate("signupIp", await clientIp()))) return out({ errors: { form: "Too many tries from this network. Please wait a little and try again." }, values: values(fd) });
  const res = await signUp(d.email, d.password);
  if (!res.ok) return out({ errors: { email: res.error }, values: values(fd) });
  const sent = `We sent a link to ${d.email}. Open it to confirm your email, then log in.`;
  if ("existing" in res) {
    // Same answer as a new sign-up, so the page never tells anyone that this email is registered.
    // The real owner gets a note by email instead.
    after(() => sendMail(buildExistingAccountMail(d.email, env().SITE_URL)).catch((e) => console.error("existing-account mail failed", e)));
    return out({ ok: true, message: sent });
  }
  await createProfile(res.userId, d);
  if (res.needsEmailConfirm) return out({ ok: true, message: sent });
  redirect("/me/start?welcome=1");
}

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return out({ errors: fieldErrors(parsed.error), values: values(fd) });
  // Many wrong passwords from one network (password spraying) is stopped here; one email is locked in signIn.
  // Only failed logins count, so people sharing a mobile network address don't block each other.
  const ip = await clientIp();
  if (!(await peekRate("loginIp", ip))) return out({ errors: { form: "Too many tries from this network. Please wait a little and try again." }, values: values(fd) });
  const res = await signIn(parsed.data.email, parsed.data.password);
  if (!res.ok) {
    await takeRate("loginIp", ip);
    return out({ errors: { form: res.error }, values: values(fd) });
  }
  redirect(safeNext(fd.get("next"), "/me"));
}

const emailOnly = z.object({ email: z.string().trim().toLowerCase().email("Enter a valid email address.") });

export async function forgotPasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = emailOnly.safeParse({ email: fd.get("email") });
  if (!parsed.success) return out({ errors: fieldErrors(parsed.error), values: values(fd) });
  if (!(await takeRate("forgotIp", await clientIp()))) return out({ errors: { email: "Too many tries from this network. Please wait a little and try again." }, values: values(fd) });
  const res = await requestPasswordReset(parsed.data.email, async (to, link) => {
    await sendMail(buildResetMail(to, env().SITE_URL, link)).catch((e) => console.error("reset mail failed", e));
  });
  if (res.kind === "limited") return out({ errors: { email: "Too many requests for this email. Please wait 15 minutes and try again." }, values: values(fd) });
  if (res.kind === "demo") return out({ errors: { email: "This demo site does not send emails. Use one of the sample accounts on the login page." }, values: values(fd) });
  return out({ ok: true, message: "If there is an account for that email, we have sent a link to choose a new password. It works for 1 hour." });
}

export async function resetPasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = z.object({ password }).safeParse({ password: fd.get("password") });
  if (!parsed.success) return out({ errors: fieldErrors(parsed.error) });
  const token = typeof fd.get("token") === "string" ? String(fd.get("token")) : undefined;
  if (!(await resetPassword(token, parsed.data.password))) {
    return out({ errors: { form: "This link has expired or was already used. Ask for a new one." } });
  }
  redirect("/me?reset=1");
}

export async function changePasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const v = await requireViewer("/me/account");
  const parsed = z.object({ current: z.string().min(1, "Enter your current password."), password })
    .safeParse({ current: fd.get("current"), password: fd.get("password") });
  if (!parsed.success) return out({ errors: fieldErrors(parsed.error) });
  if (parsed.data.current === parsed.data.password) return out({ errors: { password: "Choose a password different from your current one." } });
  const res = await changePassword(v.id, v.email, parsed.data.current, parsed.data.password);
  if (res === "locked") return out({ errors: { current: "Too many wrong passwords. Please wait 15 minutes and try again." } });
  if (res === "wrong") return out({ errors: { current: "That is not your current password." } });
  after(() => notifySecuritySafely("password", v.id, v.email));
  return out({ ok: true, message: "Password changed." });
}

/** Demo site only: sign in as a sample account with one tap. */
export async function demoLoginAction(fd: FormData) {
  const ok = await demoSignIn(String(fd.get("email") ?? ""));
  redirect(ok ? (fd.get("email") === "admin@premsetu.test" ? "/admin" : "/me") : "/login");
}

export async function logoutAction() {
  await signOut();
  redirect("/");
}

export async function signOutOthersAction(_: FormState, _fd: FormData): Promise<FormState> {
  const v = await requireViewer("/me/account");
  await signOutOthers(v.id);
  return out({ ok: true, message: "Signed out on every other phone and computer." });
}

export async function deleteAccountAction(_: FormState, fd: FormData): Promise<FormState> {
  const v = await requireViewer();
  if (fd.get("confirm") !== "DELETE") return out({ errors: { confirm: "Type DELETE in capitals to confirm." } });
  // A stolen or forgotten-open session alone must not be enough to delete an account.
  const pw = await confirmPassword(v.id, v.email, String(fd.get("current") ?? ""));
  if (pw === "locked") return out({ errors: { current: "Too many wrong passwords. Please wait 15 minutes and try again." } });
  if (pw === "wrong") return out({ errors: { current: "That is not your current password." } });
  const p = await getMyProfile(v.id);
  const photos = [p?.photo_path, ...(await myExtraPaths(v.id))].filter((x) => !!x) as string[];
  await deleteAccount(v.id);
  // The files go last: if the delete fails, the person still has their account and their photos.
  for (const path of photos) await deletePhoto(path, v.id).catch((e) => console.error("photo delete failed", e));
  after(() => notifySecuritySafely("deleted", v.id, v.email));
  redirect("/?deleted=1");
}

/** An edit of a live profile goes back to the review queue: the team hears about it. */
function tellTeamIfLive(v: { status: string | null }) {
  if (v.status === "approved") after(() => notifyTeamSafely("review"));
}

// ── Own profile ─────────────────────────────────────────────────────────────
export async function saveProfileAction(_: FormState, fd: FormData): Promise<FormState> {
  const v = await requireViewer("/me/edit");
  if (!(await takeRate("profileSave", v.id))) return out({ message: "You have saved many times in the last hour. Please wait a little and try again.", values: values(fd) });
  const parsed = profileSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return out({ errors: fieldErrors(parsed.error), values: values(fd) });
  await updateMyProfile(v.id, { ...parsed.data, state: parsed.data.state ?? (stateOf(parsed.data.city) as typeof parsed.data.state) });
  tellTeamIfLive(v);
  revalidatePath("/me");
  const p = await getMyProfile(v.id);
  const wasLive = v.status === "approved";
  return out({
    ok: true,
    message: wasLive
      ? "Saved. Your changes go to our team for a quick check before they show to others."
      : p && missingFields(p).length === 0
        ? "Saved. Your profile is complete: send it for review from My PremSetu."
        : "Saved.",
  });
}

/** One screen of the guided profile (/me/start): checks and saves only that screen's fields, then opens the next one. */
export async function saveStepAction(_: FormState, fd: FormData): Promise<FormState> {
  const v = await requireViewer("/me/start");
  const step = fd.get("step");
  if (!isStep(step) || step === "photo") redirect("/me/start");
  const p = await getMyProfile(v.id);
  // Only a profile that is not live yet: a live one is changed in the editor, which says that changes are checked first.
  if (!p || p.status !== "draft") redirect("/me/edit");
  if (!(await takeRate("profileSave", v.id))) return out({ message: "You have saved many times in the last hour. Please wait a little and try again.", values: values(fd) });
  const merged = profileValues(p);
  for (const k of STEP_FIELDS[step]) merged[k] = String(fd.get(k) ?? "").trim();
  if (step === "home" && !merged.state) merged.state = stateOf(merged.city) ?? "";
  const parsed = profileSchema.safeParse(merged);
  const errors = parsed.success ? {} : fieldErrors(parsed.error);
  for (const [k] of STEP_NEEDS[step] ?? []) if (!merged[k]) errors[k] = "Fill this in, or tap Skip for now.";
  if (Object.keys(errors).some((k) => STEP_FIELDS[step].includes(k))) return out({ errors, values: values(fd) });
  // Something saved earlier no longer passes (an old phone number, say): the editor shows it next to its field.
  if (!parsed.success) redirect("/me/edit?incomplete=1");
  await updateMyProfile(v.id, parsed.data);
  revalidatePath("/me");
  redirect(`/me/start?s=${fd.get("then") === "done" ? "done" : nextStep(step)}`);
}

export async function savePromptsAction(_: FormState, fd: FormData): Promise<FormState> {
  const v = await requireViewer("/me/edit");
  const parsed = promptsSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return out({ errors: fieldErrors(parsed.error), values: values(fd) });
  await setMyPrompts(v.id, parsed.data);
  tellTeamIfLive(v);
  revalidatePath("/me");
  revalidatePath("/me/edit");
  return out({
    ok: true,
    message: v.status === "approved" ? "Saved. Your changes go to our team for a quick check before they show to others." : "Saved.",
    values: values(fd),
  });
}

export async function uploadPhotoAction(_: FormState, fd: FormData): Promise<FormState> {
  const v = await requireViewer("/me/edit");
  const file = fd.get("photo");
  if (!(file instanceof File) || file.size === 0) return out({ errors: { photo: "Choose a photo first." } });
  if (!(await takeRate("photoUpload", v.id))) return out({ errors: { photo: "You have changed photos many times today. Please try again tomorrow." } });
  const saved = await savePhoto(v.id, Buffer.from(await file.arrayBuffer()));
  if (typeof saved !== "string") return out({ errors: { photo: saved.error } });
  const before = await getMyProfile(v.id);
  await setMyPhotoPath(v.id, saved);
  tellTeamIfLive(v);
  if (before?.photo_path) await deletePhoto(before.photo_path, v.id).catch(() => {});
  revalidatePath("/me");
  revalidatePath("/me/edit");
  revalidatePath("/me/start");
  return out({ ok: true, message: v.status === "approved" ? "Photo added. Our team checks it before others see it." : "Photo saved." });
}

export async function uploadExtraPhotoAction(_: FormState, fd: FormData): Promise<FormState> {
  const v = await requireViewer("/me/edit");
  const file = fd.get("extra");
  if (!(file instanceof File) || file.size === 0) return out({ errors: { extra: "Choose a photo first." } });
  if (!(await takeRate("photoUpload", v.id))) return out({ errors: { extra: "You have changed photos many times today. Please try again tomorrow." } });
  if ((await extraPhotos(v.id, v.id)).length >= MAX_EXTRA_PHOTOS) {
    return out({ errors: { extra: "You already have 4 more photos. Remove one first." } });
  }
  const saved = await savePhoto(v.id, Buffer.from(await file.arrayBuffer()), "extra");
  if (typeof saved !== "string") return out({ errors: { extra: saved.error } });
  if (!(await addExtraPhoto(v.id, saved))) {
    await deletePhoto(saved, v.id).catch(() => {});
    return out({ errors: { extra: "You already have 4 more photos. Remove one first." } });
  }
  tellTeamIfLive(v);
  revalidatePath("/me");
  revalidatePath("/me/edit");
  return out({ ok: true, message: v.status === "approved" ? "Photo added. Our team checks it before others see it." : "Photo saved." });
}

export async function removeExtraPhotoAction(fd: FormData) {
  const v = await requireViewer("/me/edit");
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success) return;
  const path = await removeExtraPhoto(v.id, id.data);
  if (path) await deletePhoto(path, v.id).catch(() => {});
  revalidatePath("/me/edit");
}

export async function removePhotoAction() {
  const v = await requireViewer("/me/edit");
  const p = await getMyProfile(v.id);
  if (p?.photo_path) {
    await setMyPhotoPath(v.id, null);
    await deletePhoto(p.photo_path, v.id).catch(() => {});
  }
  revalidatePath("/me/edit");
  revalidatePath("/me/start");
}

export async function submitForReviewAction(fd?: FormData) {
  const v = await requireViewer();
  // The registration fee comes first (the database refuses the review otherwise).
  if (!v.isRegistered) redirect("/membership#registration");
  const p = await getMyProfile(v.id);
  if (!p || missingFields(p).length) redirect("/me/start");
  await setMyStatus(v.id, "pending_review");
  after(() => notifyTeamSafely("review"));
  revalidatePath("/me");
  if (fd?.get("then") === "me") redirect("/me"); // sent from the edit page: back to where the answer will show
}

export async function photoVisibilityAction(form: FormData) {
  const v = await requireViewer();
  const vis = z.enum(["members", "matches"]).safeParse(form.get("visibility"));
  if (!vis.success) redirect("/me/account");
  await setPhotoVisibility(v.id, vis.data);
  revalidatePath("/me/account");
  redirect("/me/account?photo=saved#photo-vis");
}

export async function emailPrefsAction(form: FormData) {
  const v = await requireViewer();
  await setEmailPrefs(v.id, form.get("on_interest") === "on", form.get("on_people") === "on");
  revalidatePath("/me/account");
  redirect("/me/account?email=saved#email");
}

/** "Let people see that I viewed their profile" on or off. Off also removes the visits already noted. */
export async function viewPrefsAction(form: FormData) {
  const v = await requireViewer();
  await setHideViews(v.id, form.get("show_views") !== "on");
  revalidatePath("/me/account");
  redirect("/me/account?views=saved#views");
}

export async function hideProfileAction(fd: FormData) {
  const v = await requireViewer();
  await setMyStatus(v.id, "hidden");
  revalidatePath("/me");
  // Closed because a rishta is fixed (the last step on a match): say so on the page they land on.
  if (fd.get("fixed") === "1") redirect("/me?fixed=1");
}

export async function unhideProfileAction() {
  const v = await requireViewer();
  if (v.status !== "hidden") return; // a draft goes through "Send for review", which checks that it is complete
  await setMyStatus(v.id, "pending_review");
  after(() => notifyTeamSafely("review"));
  revalidatePath("/me");
}

// ── Interests ───────────────────────────────────────────────────────────────
export async function sendInterestAction(fd: FormData) {
  const v = await requireViewer();
  const to = uuid.safeParse(fd.get("to"));
  if (!to.success) return;
  if (!v.isMember) redirect("/membership");
  const note = interestNoteSchema.safeParse(fd.get("note") ?? "");
  if (!note.success) redirect(`/p/${to.data}?refused=note`);
  const r = await sendInterest(v.id, to.data, note.data ?? null);
  if (r === "sent") after(() => notifySafely("interest", v.id, to.data));
  revalidatePath(`/p/${to.data}`);
  revalidatePath("/me");
  revalidatePath("/browse");
  revalidatePath("/me/saved");
  // Refused by the database: the daily limit, a block, or a profile that changed.
  if (r === "not_allowed") redirect(`/p/${to.data}?refused=1`);
}

// ── Partner preferences ─────────────────────────────────────────────────────
export async function savePrefsAction(_: FormState, fd: FormData): Promise<FormState> {
  const v = await requireViewer("/me/preferences");
  const parsed = prefsSchema.safeParse({
    ageMin: fd.get("ageMin"), ageMax: fd.get("ageMax"),
    religions: fd.getAll("religions"), states: fd.getAll("states"), marital: fd.getAll("marital"),
    noManglik: fd.get("noManglik") ?? "0", minHeight: fd.get("minHeight") ?? "", community: fd.get("community") ?? "",
    vegOnly: fd.get("vegOnly") ?? "0",
  });
  if (!parsed.success) return out({ errors: fieldErrors(parsed.error) });
  await savePrefs(v.id, parsed.data);
  revalidatePath("/me");
  return out({ ok: true, message: "Saved. Suggestions on My PremSetu now follow these preferences." });
}

/** One-tap start from an empty "Suggested for you": saves just an age range (everything else stays open). */
export async function quickPrefsAction(fd: FormData) {
  const v = await requireViewer("/me");
  const [a, b] = String(fd.get("range") ?? "").split("-");
  const parsed = prefsSchema.safeParse({ ageMin: a, ageMax: b, religions: [], states: [], marital: [] });
  if (!parsed.success) redirect("/me/preferences");
  await savePrefs(v.id, parsed.data);
  revalidatePath("/me");
  redirect("/me#suggested-h");
}

/** One tap from the dashboard: loosen one saved choice (age by 3 years each side, or any religion, place or marital status). */
export async function widenPrefsAction(fd: FormData) {
  const v = await requireViewer("/me");
  const p = await getPrefs(v.id);
  const kind = String(fd.get("kind") ?? "");
  if (!p || !(WIDEN_KINDS as readonly string[]).includes(kind)) redirect("/me/preferences");
  const w = widen(p, kind as WidenKind);
  const parsed = prefsSchema.safeParse({ ageMin: w.age_min, ageMax: w.age_max, religions: w.religions, states: w.states, marital: w.marital });
  if (!parsed.success) redirect("/me/preferences");
  await savePrefs(v.id, parsed.data);
  revalidatePath("/me");
  redirect("/me#suggested-h");
}

/** Live count for the preferences form; null when the answers are not valid yet. Read-only. */
export async function prefsCountAction(fd: FormData): Promise<number | null> {
  const v = await requireViewer("/me/preferences");
  if (!(await takeRate("countIp", v.id))) return null;
  const parsed = prefsSchema.safeParse({
    ageMin: fd.get("ageMin"), ageMax: fd.get("ageMax"),
    religions: fd.getAll("religions"), states: fd.getAll("states"), marital: fd.getAll("marital"),
    noManglik: fd.get("noManglik") ?? "0", minHeight: fd.get("minHeight") ?? "", community: fd.get("community") ?? "",
    vegOnly: fd.get("vegOnly") ?? "0",
  });
  if (!parsed.success) return null;
  const d = parsed.data;
  return countForPrefs(v, { age_min: d.ageMin, age_max: d.ageMax, religions: d.religions, states: d.states, marital: d.marital,
    no_manglik: d.noManglik, min_height: d.minHeight, community: d.community, veg_only: d.vegOnly });
}

/** Live result count for the browse filters (signed in or not; RLS bounds it). Read-only. Null keeps the old count. */
export async function browseCountAction(fd: FormData): Promise<number | null> {
  const parsed = browseSchema.safeParse(Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string" && v !== "")));
  if (!parsed.success) return null;
  if (!(await takeRate("countIp", await clientIp()))) return null;
  const f = parsed.data;
  if (f.minAge > f.maxAge) [f.minAge, f.maxAge] = [f.maxAge, f.minAge];
  return (await browse(await currentViewer(), { ...f, page: 1 })).total;
}

// ── Shortlist and blocks ────────────────────────────────────────────────────
export async function toggleSavedAction(fd: FormData) {
  const v = await requireViewer();
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success) return;
  const save = fd.get("save") === "1";
  if (await setSaved(v.id, id.data, save)) await rememberDemoSaved(v.id, id.data, save, () => dbSavedIds(v.id));
  revalidatePath(`/p/${id.data}`);
  revalidatePath("/browse");
  revalidatePath("/");
  revalidatePath("/me");
  revalidatePath("/me/saved");
}

export async function blockAction(fd: FormData) {
  const v = await requireViewer();
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success || id.data === v.id) return;
  await blockProfile(v.id, id.data);
  revalidatePath("/me");
  redirect("/me?blocked=1");
}

export async function unblockAction(fd: FormData) {
  const v = await requireViewer();
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success) return;
  await unblockProfile(v.id, id.data);
  revalidatePath("/me/account");
}

export async function answerInterestAction(fd: FormData) {
  const v = await requireViewer();
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success) return;
  const accept = fd.get("answer") === "accept";
  const from = await answerInterest(v.id, id.data, accept);
  if (accept && from) after(() => notifySafely("match", from, v.id));
  revalidatePath("/me");
  revalidatePath("/me/activity");
  if (from) revalidatePath(`/p/${from}`);
  // The match moment: straight to their profile, where the number now shows.
  if (accept && from) redirect(`/p/${from}?matched=1`);
}

export async function withdrawInterestAction(fd: FormData) {
  const v = await requireViewer();
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success) return;
  await withdrawInterest(v.id, id.data);
  revalidatePath("/me");
}

export async function reportAction(_: FormState, fd: FormData): Promise<FormState> {
  const v = await requireViewer();
  const id = uuid.safeParse(fd.get("id"));
  const parsed = reportSchema.safeParse({ kind: fd.get("kind") ?? undefined, reason: fd.get("reason") ?? "" });
  if (!id.success) return out({ errors: { reason: "Something went wrong. Reload the page." } });
  if (!parsed.success) return out({ errors: fieldErrors(parsed.error) });
  if (!(await takeRate("report", v.id))) return out({ errors: { reason: "You have reached today's limit. Please try again tomorrow." } });
  await reportProfile(v.id, id.data, parsed.data.reason);
  after(() => notifyTeamSafely("report"));
  if (fd.get("block") === "on" && id.data !== v.id) {
    await blockProfile(v.id, id.data);
    revalidatePath("/me");
    redirect("/me?blocked=1&reported=1");
  }
  return out({ ok: true, message: "Thank you. Our team will look at this profile within one working day." });
}

// ── Membership ──────────────────────────────────────────────────────────────
export async function startCheckoutAction(fd: FormData) {
  const v = await currentViewer();
  if (!v) redirect("/login?next=/membership");
  const product = fd.get("product");
  if (!isProduct(product)) redirect("/membership");
  if (product === "registration" && v.isRegistered) redirect("/me");
  if (isLowerPlan(v.plan, v.isMember, product)) redirect("/membership");
  if (!gatewayEnabled()) redirect(`/membership?pick=${product}#upi`);
  const p = await getMyProfile(v.id);
  if (!p?.phone) redirect("/me/edit?need=phone#phone");
  const url = await startMembershipCheckout({ id: v.id, name: p.full_name, email: v.email, phone: p.phone }, product);
  redirect(url);
}

/** A member says they paid by UPI and gives the UTR. Records a claim; the team confirms it after checking the bank. */
export async function claimUpiAction(_: FormState, fd: FormData): Promise<FormState> {
  const v = await currentViewer();
  if (!v) redirect("/login?next=/membership");
  if (!env().UPI_ID) return out({ errors: { utr: "Something went wrong. Reload the page." } });
  const product = fd.get("product");
  if (!isProduct(product) || isLowerPlan(v.plan, v.isMember, product)) return out({ errors: { utr: "Something went wrong. Reload the page." } });
  if (!(await takeRate("upiClaim", v.id))) return out({ errors: { utr: "Too many tries from this network. Please wait a little and try again." }, values: values(fd) });
  const utr = cleanUtr(String(fd.get("utr") ?? ""));
  if (!utr) return out({ errors: { utr: "The UTR is the 12-digit number in your UPI app (UTR or UPI Ref No.)." }, values: values(fd) });
  const amount = pricePaise(product);
  const r = await recordUpiClaim(v.id, `ps_${randomUUID().replace(/-/g, "")}`, amount, utr, product);
  if (r === "used") return out({ errors: { utr: "This UTR has already been sent. If you think that is wrong, write to us." }, values: values(fd) });
  if (r === "waiting") return out({ errors: { utr: "Your earlier payment is still being checked. Please wait for it." } });
  if (r === "member") return out({ errors: { utr: "You are already a member." } });
  after(() => notifyUpiClaimSafely(v.id, utr, amount));
  revalidatePath("/membership");
  return out({ ok: true, message: "Thank you. We will check your payment and switch on your membership, usually within a few hours. We will email you." });
}

// ── Admin ───────────────────────────────────────────────────────────────────
export async function adminStatusAction(fd: FormData) {
  const v = await requireAdmin();
  const id = uuid.safeParse(fd.get("id"));
  const status = z.enum(["approved", "hidden", "draft"]).safeParse(fd.get("status"));
  if (!id.success || !status.success) return;
  const text = (k: string) => String(fd.get(k) ?? "").trim().slice(0, 300) || null;
  const reasons = REVIEW_REASONS.filter((r) => fd.getAll("reason").includes(r));
  const news = await adminReview(v.id, id.data, status.data, text("note"), reasons, text("message"));
  if (news) after(() => notifyReviewSafely(id.data, news));
  revalidatePath("/admin", "layout");
}

export async function adminReportAction(fd: FormData) {
  const v = await requireAdmin();
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success) return;
  const note = String(fd.get("note") ?? "").slice(0, 300) || null;
  await adminResolveReport(v.id, id.data, fd.get("decision") === "hide", note);
  revalidatePath("/admin");
}

const ORDER = z.string().regex(/^ps_[0-9a-f]{32}$/);

export async function adminUpiAction(fd: FormData) {
  const v = await requireAdmin();
  const order = ORDER.safeParse(fd.get("order"));
  if (!order.success) return;
  const ok = fd.get("decision") === "confirm";
  const note = String(fd.get("note") ?? "").trim().slice(0, 300) || null;
  const uid = await adminReviewUpi(v.id, order.data, ok, note);
  if (uid && ok) after(() => notifyMemberSafely(uid));
  revalidatePath("/admin");
}

/** Everything the team changes can show on several team pages at once. */
const teamDone = () => revalidatePath("/admin", "layout");
const noteOf = (fd: FormData, k = "note", max = 300) => String(fd.get(k) ?? "").trim().slice(0, max) || null;

export async function adminCheckAction(fd: FormData) {
  const v = await requireAdmin();
  const id = uuid.safeParse(fd.get("id"));
  const kind = z.enum(CHECKS).safeParse(fd.get("kind"));
  if (!id.success || !kind.success) return;
  await adminSetCheck(v.id, id.data, kind.data, fd.get("done") === "1");
  teamDone();
}

export async function adminNoteAction(fd: FormData) {
  const v = await requireAdmin();
  const id = uuid.safeParse(fd.get("id"));
  const note = noteOf(fd, "note", 500);
  if (!id.success || !note) return;
  await adminAddNote(v.id, id.data, note);
  teamDone();
}

export async function adminRemoveNoteAction(fd: FormData) {
  const v = await requireAdmin();
  const note = uuid.safeParse(fd.get("note"));
  if (!note.success) return;
  await adminRemoveNote(v.id, note.data);
  teamDone();
}

/** Money the team took by hand. The price is the server's; a smaller plan is never sold over a bigger one. */
export async function adminRecordPaymentAction(fd: FormData) {
  const v = await requireAdmin();
  const id = uuid.safeParse(fd.get("id"));
  const product = fd.get("product");
  if (!id.success || !isProduct(product)) return;
  const p = await adminPerson(v.id, id.data);
  if (!p || isLowerPlan(p.plan as PlanId | null, p.member, product)) return;
  if (await adminRecordPayment(v.id, id.data, product, pricePaise(product), noteOf(fd))) after(() => notifyMemberSafely(id.data));
  teamDone();
}

export async function adminRefundAction(fd: FormData) {
  const v = await requireAdmin();
  const order = ORDER.safeParse(fd.get("order"));
  if (!order.success) return;
  await adminRefund(v.id, order.data, noteOf(fd));
  teamDone();
}

// ── Setu Sathi call-back ────────────────────────────────────────────────────
/** A Setu Sathi family asks the team to call them back. */
export async function requestCallbackAction() {
  const v = await requireViewer("/me");
  if (!v.isMember || v.plan !== "setu_sathi") redirect("/membership");
  if (await takeRate("callback", v.id)) {
    const added = await addCallback(v.id);
    if (added) after(() => notifyCallbackSafely(v.id));
  }
  revalidatePath("/me");
  redirect("/me?callback=1#sathi-h");
}

export async function adminCallbackAction(fd: FormData) {
  const v = await requireAdmin();
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success) return;
  await adminCallbackDone(v.id, id.data);
  revalidatePath("/admin");
}

// ── Ask the family ──────────────────────────────────────────────────────────
/** Makes (or renews) the member's family link and returns its path. */
export async function openFamilyLinkAction(): Promise<string | null> {
  const v = await requireViewer("/me/saved");
  if (!v.hasProfile || !(await takeRate("familyLink", v.id))) return null;
  const token = await openFamilyLink(v.id);
  revalidatePath("/me/saved");
  return `/f/${token}`;
}

export async function endFamilyLinkAction() {
  const v = await requireViewer("/me/saved");
  await endFamilyLink(v.id);
  revalidatePath("/me/saved");
}

/** A family member says who they are. No account: only this browser remembers it. */
export async function familyNameAction(fd: FormData) {
  const token = String(fd.get("token") ?? ""), name = String(fd.get("name") ?? "").trim().replace(/\s+/g, " ");
  if (!TOKEN.test(token)) return;
  const jar = await cookies();
  if (VOTER.test(name)) {
    // A new name is a new person (a phone passed from Mummy to Papa), so each keeps their own answers.
    const had = readFamilyCookie(jar);
    jar.set(FAMILY_COOKIE, `${had?.name === name ? had.key : randomUUID()}:${name}`, {
      httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/f", maxAge: 60 * 60 * 24 * 60,
    });
  }
  redirect(`/f/${token}`);
}

export async function familyAnswerAction(fd: FormData) {
  const token = String(fd.get("token") ?? ""), person = uuid.safeParse(fd.get("person")), answer = ANSWERS.find((a) => a === fd.get("answer"));
  const me = readFamilyCookie(await cookies());
  if (!TOKEN.test(token) || !person.success || !answer || !me) return;
  if (!(await takeRate("familyIp", await clientIp()))) return;
  await castFamilyVote(token, person.data, me, answer);
  revalidatePath(`/f/${token}`);
}

// ── Kundali ─────────────────────────────────────────────────────────────────
export async function saveBirthAction(_: FormState, fd: FormData): Promise<FormState> {
  const v = await requireViewer("/me/kundali");
  if (!v.hasProfile) redirect("/me");
  const unknown = fd.get("unknown") === "on";
  const time = String(fd.get("time") ?? "").trim();
  const place = String(fd.get("place") ?? "");
  if (!cityById(place)) return out({ errors: { place: "Choose your birth place from the list." }, values: values(fd) });
  if (!unknown && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return out({ errors: { time: "Enter the time like 06:45, or tick \"I don't know\"." }, values: values(fd) });
  await saveMyBirth(v.id, { time: unknown ? null : time, place });
  revalidatePath("/me/kundali");
  redirect("/me/kundali");
}
