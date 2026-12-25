import { EmptyState } from "@/components/empty-state";
import { CHANGE_PW_KEYS, DELETE_KEYS, SIGN_OUT_OTHERS_KEYS } from "@/lib/i18n-keys";
import { pick } from "@/lib/i18n-dict";
import { Ban, ChevronDown, ChevronRight, Download, Eye, EyeOff, Globe, HeartHandshake, KeyRound, ShieldCheck, Sparkles, Trash2, Users, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { MeHead } from "@/components/me-head";
import { getEmailPrefs, getHideViews, getMyProfile, getPrefs, myBlocks } from "@/lib/data";
import { requireViewer } from "@/lib/session";
import { AutoSave } from "@/components/auto-save";
import { emailPrefsAction, photoVisibilityAction, unblockAction, viewPrefsAction } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { DeleteForm } from "./delete-form";
import { PasswordForm } from "./password-form";
import { SignOutOthers } from "./sign-out-others";
import { getLang, getT } from "@/lib/i18n";
import { cookies } from "next/headers";
import { ThemePicker } from "@/components/theme-toggle";
import { TextSizePicker } from "@/components/text-size";
import { themeFromCookie } from "@/lib/theme";
import { usesKundali } from "@/lib/faith";
import { myBirth } from "@/lib/astro/store";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("me.account"), robots: { index: false } };
}

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ photo?: string; email?: string; views?: string }> }) {
  const v = await requireViewer("/me/account");
  const [{ photo, email, views }, blocks, me, mail, hideViews, prefs] = await Promise.all([searchParams, myBlocks(v.id), getMyProfile(v.id), getEmailPrefs(v.id), getHideViews(v.id), getPrefs(v.id)]);
  // The menu leaves the kundali out for faiths that do not match them; this is the way in for those who want it all the same.
  const offerKundali = !!me?.religion && !usesKundali(me.religion, !!(await myBirth(v.id))?.place);
  const vis = me?.photo_visibility ?? "members";
  const [t, lang] = [await getT(), await getLang()];
  const theme = themeFromCookie((await cookies()).get("theme")?.value);
  return (
    <div className="container-narrow pt-6 pb-10 grid gap-6">
      <MeHead back={t("common.back")} title={t("me.account")} />

      {me && (
        <section className="card p-6 grid gap-3" aria-labelledby="photo-vis">
          <h2 id="photo-vis" className="font-semibold text-lg scroll-mt-12">{t("pv.title")}</h2>
          {photo === "saved" && <p className="notice notice-ok" role="status">{t("pv.saved")}</p>}
          <form action={photoVisibilityAction} className="grid gap-3">
            <fieldset className="grid gap-2">
              <legend className="sr-only">{t("pv.title")}</legend>
              {(["members", "matches"] as const).map((o) => (
                <label key={o} className="flex gap-3 items-start rounded-[10px] border border-line p-3 cursor-pointer has-[:checked]:border-rose has-[:checked]:bg-rose-soft/40">
                  <input type="radio" name="visibility" value={o} defaultChecked={vis === o} className="mt-1 size-4 accent-rose" />
                  <span className="grid gap-0.5">
                    <span className="font-semibold">{t(o === "members" ? "pv.members" : "pv.matches")}</span>
                    <span className="text-sm text-muted">{t(o === "members" ? "pv.membersD" : "pv.matchesD")}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            <p className="hint">{t("pv.noReview")}</p>
            <AutoSave label={t("pv.save")} saving={t("common.saving")} />
          </form>
        </section>
      )}

      {me && (
        <section className="card p-6 grid gap-3" aria-labelledby="email">
          <h2 id="email" className="font-semibold text-lg scroll-mt-12">{t("em.title")}</h2>
          {email === "saved" && <p className="notice notice-ok" role="status">{t("pv.saved")}</p>}
          <form action={emailPrefsAction} className="grid gap-3">
            <label className="flex gap-4 items-start justify-between cursor-pointer rounded-2xl bg-page p-4">
              <span className="grid gap-0.5 order-first">
                <span className="font-semibold">{t("em.onInterest")}</span>
                <span className="text-sm text-muted">{t("em.onInterestD", { email: v.email })}</span>
              </span>
              <input type="checkbox" role="switch" name="on_interest" defaultChecked={mail.on_interest} className="switch mt-0.5" />
            </label>
            <label className="flex gap-4 items-start justify-between cursor-pointer rounded-2xl bg-page p-4">
              <span className="grid gap-0.5 order-first">
                <span className="font-semibold">{t("em.onPeople")}</span>
                <span className="text-sm text-muted">{t(prefs ? "em.onPeopleD" : "em.onPeopleNo")}</span>
              </span>
              <input type="checkbox" role="switch" name="on_people" defaultChecked={mail.on_people} className="switch mt-0.5" />
            </label>
            <AutoSave label={t("pv.save")} saving={t("common.saving")} />
          </form>
        </section>
      )}

      {me && (
        <section className="card p-6 grid gap-3" aria-labelledby="views">
          <h2 id="views" className="font-semibold text-lg scroll-mt-12">{t("pvw.title")}</h2>
          {views === "saved" && <p className="notice notice-ok" role="status">{t("pv.saved")}</p>}
          <form action={viewPrefsAction} className="grid gap-3">
            <label className="flex gap-4 items-start justify-between cursor-pointer rounded-2xl bg-page p-4">
              <span className="grid gap-0.5 order-first">
                <span className="font-semibold">{t("pvw.show")}</span>
                <span className="text-sm text-muted">{t("pvw.showD")}</span>
              </span>
              <input type="checkbox" role="switch" name="show_views" defaultChecked={!hideViews} className="switch mt-0.5" />
            </label>
            <AutoSave label={t("pv.save")} saving={t("common.saving")} />
          </form>
        </section>
      )}

      <section className="card p-6 grid gap-3" aria-labelledby="look">
        <h2 id="look" className="font-semibold text-lg scroll-mt-12">{t("th.title")}</h2>
        <p className="text-sm text-muted">{t("th.body")}</p>
        <ThemePicker initial={theme} legend={t("th.title")} labels={{ auto: t("th.auto"), light: t("th.light"), dark: t("th.dark") }} />
        <p className="text-sm font-semibold mt-1">{t("ts.label")}</p>
        <TextSizePicker initial={(await cookies()).get("ts")?.value === "lg"} legend={t("ts.label")} normal={t("ts.normal")} large={t("ts.large")} />
      </section>

      {offerKundali && (
        <Link href="/me/kundali" className="card card-hover p-5 flex items-center gap-3 no-underline text-ink">
          <Sparkles size={19} className="text-rose shrink-0" aria-hidden="true" />
          <span className="grid gap-0.5"><span className="font-semibold">{t("ac.kundali")}</span><span className="text-sm text-muted">{t("ac.kundaliD")}</span></span>
          <ChevronRight size={18} className="ml-auto shrink-0 text-muted" aria-hidden="true" />
        </Link>
      )}


      {/* Things people rarely need: one tap opens each, so the page is short. */}
      <div className="grid gap-2">
        <Fold id="who" icon={Eye} title={t("ac.who")} hint={t("ac.whoHint")}>
          <dl className="grid gap-4">
            {([
              [Globe, t("ac.anyone"), t("ac.anyoneD")],
              [Users, t("ac.members"), `${vis === "matches" ? t("ac.membersDMatches") : t("ac.membersD")} ${t("ac.activeD")}`],
              [HeartHandshake, t("ac.matches"), t("ac.matchesD")],
              [EyeOff, t("ac.never"), t("ac.neverD")],
            ] as const).map(([Icon, term, desc]) => (
              <div key={term} className="grid gap-0.5">
                <dt className="flex items-center gap-3 font-semibold"><span className="icon-tile size-9 rounded-xl shrink-0"><Icon size={17} aria-hidden="true" /></span>{term}</dt>
                <dd className="text-sm text-muted pl-12">{desc}</dd>
              </div>
            ))}
          </dl>
          <p className="text-muted text-sm">{t("ac.signedA", { email: v.email })} <Link href="/me">{t("me.title")}</Link>.</p>
        </Fold>

        <Fold id="blocked" icon={Ban} title={t("ac.blocked")} hint={blocks.length ? t("ac.blockedN", { n: blocks.length }) : t("empty.blockedTitle")}>
          {blocks.length === 0 ? (
            <EmptyState compact icon={ShieldCheck} title={t("empty.blockedTitle")}>{t("empty.blockedBody")}</EmptyState>
          ) : (
            <ul className="divide-y divide-line">
              {blocks.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 py-2">
                  <span>{b.name} <span className="text-sm text-muted">· {t("ac.since", { date: new Date(b.created_at).toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }) })}</span></span>
                  <form action={unblockAction}>
                    <input type="hidden" name="id" value={b.id} />
                    <SubmitButton className="btn btn-quiet" pending="…">{t("ac.unblock")}</SubmitButton>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </Fold>

        <Fold id="pw" icon={KeyRound} title={t("cp.title")} hint={t("cp.hint")}>
          <PasswordForm strings={pick(lang, CHANGE_PW_KEYS)} />
          <SignOutOthers strings={pick(lang, SIGN_OUT_OTHERS_KEYS)} />
          <p className="text-sm text-muted">{t("cp.forgot")}</p>
        </Fold>

        <Fold id="mydata" icon={Download} title={t("md.title")} hint={t("md.hint")}>
          <p className="text-muted">{t("md.body")}</p>
          {/* A plain link: the browser saves the file. Not a <Link>, which would try to render it as a page. */}
          <a href="/api/my-data" download className="btn btn-secondary justify-self-start">
            <Download size={16} aria-hidden="true" />{t("md.button")}
          </a>
        </Fold>

        <Fold id="del" icon={Trash2} title={t("ac.delete")} hint={t("ac.deleteHint")} danger>
          <p>{t("ac.deleteBody")}</p>
          <DeleteForm strings={pick(lang, DELETE_KEYS)} />
        </Fold>
      </div>
    </div>
  );
}

/** A settings row that opens on tap. The id stays on the box so old links (#pw, #del) still land here. */
function Fold({ id, icon: Icon, title, hint, danger, children }: { id: string; icon: LucideIcon; title: string; hint: string; danger?: boolean; children: ReactNode }) {
  return (
    <details id={id} className={`card group scroll-mt-24 ${danger ? "border-bad/30" : ""}`}>
      <summary className="flex items-center gap-3 px-5 py-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
        <span className={`icon-tile size-9 rounded-xl shrink-0 ${danger ? "text-bad" : ""}`}><Icon size={17} aria-hidden="true" /></span>
        <span className="grid flex-1 min-w-0">
          <h2 className="font-semibold">{title}</h2>
          <span className="text-sm text-muted truncate">{hint}</span>
        </span>
        <ChevronDown size={18} aria-hidden="true" className="text-muted shrink-0 transition-transform group-open:rotate-180" />
      </summary>
      <div className="grid gap-3 px-5 pb-5">{children}</div>
    </details>
  );
}
