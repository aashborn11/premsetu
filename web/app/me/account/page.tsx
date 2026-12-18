import { EmptyState } from "@/components/empty-state";
import { Download, EyeOff, Globe, HeartHandshake, ShieldCheck, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { getEmailPrefs, getMyProfile, myBlocks } from "@/lib/data";
import { requireViewer } from "@/lib/session";
import { AutoSave } from "@/components/auto-save";
import { emailPrefsAction, photoVisibilityAction, unblockAction } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { DeleteForm } from "./delete-form";
import { PasswordForm } from "./password-form";
import { getLang, getT } from "@/lib/i18n";
import { cookies } from "next/headers";
import { ThemePicker, type Theme } from "@/components/theme-toggle";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("me.account"), robots: { index: false } };
}

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ photo?: string; email?: string }> }) {
  const v = await requireViewer("/me/account");
  const [{ photo, email }, blocks, me, mail] = await Promise.all([searchParams, myBlocks(v.id), getMyProfile(v.id), getEmailPrefs(v.id)]);
  const vis = me?.photo_visibility ?? "members";
  const [t, lang] = [await getT(), await getLang()];
  const tc = (await cookies()).get("theme")?.value;
  const theme: Theme = tc === "light" || tc === "dark" ? tc : "auto";
  return (
    <div className="container-narrow py-10 grid gap-6">
      <div className="grid gap-2">
        <Link href="/me" className="text-sm">{t("common.back")}</Link>
        <h1 className="text-3xl font-semibold">{t("me.account")}</h1>
      </div>

      {/* Jump bar (as in the profile editor): every setting one tap away on a long phone page. */}
      <nav aria-label={t("ed.jump")} className="sticky top-[4.25rem] z-20 -mx-1 px-1 py-2 bg-page/90 backdrop-blur flex gap-2 overflow-x-auto">
        {([["who", t("ac.jWho")], ...(me ? [["photo-vis", t("ac.jPhoto")], ["email", t("ac.jEmail")]] : []), ["blocked", t("ac.jBlocked")], ["look", t("ac.jLook")],
          ["pw", t("cp.title")], ["mydata", t("ac.jData")], ["del", t("ac.jDelete")]] as [string, string][]).map(([id, label]) => (
          <a key={id} href={`#${id}`} className="chip chip-sm shrink-0 no-underline text-ink">{label}</a>
        ))}
      </nav>

      <section className="card p-6 grid gap-3" aria-labelledby="who">
        <h2 id="who" className="font-semibold text-lg scroll-mt-12">{t("ac.who")}</h2>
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
      </section>

      {me && (
        <section className="card p-6 grid gap-3" aria-labelledby="photo-vis">
          <h2 id="photo-vis" className="font-semibold text-lg scroll-mt-12">{t("pv.title")}</h2>
          {photo === "saved" && <p className="notice notice-ok" role="status">{t("pv.saved")}</p>}
          <form action={photoVisibilityAction} className="grid gap-3">
            <fieldset className="grid gap-2">
              <legend className="sr-only">{t("pv.title")}</legend>
              {(["members", "matches"] as const).map((o) => (
                <label key={o} className="flex gap-3 items-start rounded-[10px] border border-line p-3 cursor-pointer has-[:checked]:border-rose has-[:checked]:bg-rose-soft/40">
                  <input type="radio" name="visibility" value={o} defaultChecked={vis === o} className="mt-1 size-4 accent-[#b0164f]" />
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
            <AutoSave label={t("pv.save")} saving={t("common.saving")} />
          </form>
        </section>
      )}

      <section className="card p-6 grid gap-3" aria-labelledby="blocked">
        <h2 id="blocked" className="font-semibold text-lg scroll-mt-12">{t("ac.blocked")}</h2>
        {blocks.length === 0 ? (
          <EmptyState compact icon={ShieldCheck} title={t("empty.blockedTitle")}>{t("empty.blockedBody")}</EmptyState>
        ) : (
          <ul className="divide-y divide-line">
            {blocks.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-2">
                <span>{b.name} <span className="text-sm text-muted">· {t("ac.since", { date: new Date(b.created_at).toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short" }) })}</span></span>
                <form action={unblockAction}>
                  <input type="hidden" name="id" value={b.id} />
                  <SubmitButton className="btn btn-quiet" pending="…">{t("ac.unblock")}</SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card p-6 grid gap-3" aria-labelledby="look">
        <h2 id="look" className="font-semibold text-lg scroll-mt-12">{t("th.title")}</h2>
        <p className="text-sm text-muted">{t("th.body")}</p>
        <ThemePicker initial={theme} legend={t("th.title")} labels={{ auto: t("th.auto"), light: t("th.light"), dark: t("th.dark") }} />
      </section>

      <section className="card p-6 grid gap-3" aria-labelledby="pw">
        <h2 id="pw" className="font-semibold text-lg scroll-mt-12">{t("cp.title")}</h2>
        <PasswordForm lang={lang} />
        <p className="text-sm text-muted">{t("cp.forgot")}</p>
      </section>

      <section className="card p-6 grid gap-3" aria-labelledby="mydata">
        <h2 id="mydata" className="font-semibold text-lg scroll-mt-12">{t("md.title")}</h2>
        <p className="text-muted">{t("md.body")}</p>
        {/* A plain link: the browser saves the file. Not a <Link>, which would try to render it as a page. */}
        <a href="/api/my-data" download className="btn btn-secondary justify-self-start">
          <Download size={16} aria-hidden="true" />{t("md.button")}
        </a>
      </section>

      <section className="card p-6 grid gap-3 border-bad/30" aria-labelledby="del">
        <h2 id="del" className="font-semibold text-lg scroll-mt-12">{t("ac.delete")}</h2>
        <p>{t("ac.deleteBody")}</p>
        <DeleteForm lang={lang} />
      </section>
    </div>
  );
}
