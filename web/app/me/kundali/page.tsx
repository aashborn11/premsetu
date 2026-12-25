import type { Metadata } from "next";
import { BABA_EXTRA, BABA_PREFIXES, BIRTH_KEYS } from "@/lib/i18n-keys";
import { pick, pickPrefix } from "@/lib/i18n-dict";
import { ListenButton } from "@/components/listen-button";
import Link from "next/link";
import { MeHead } from "@/components/me-head";
import { redirect } from "next/navigation";
import { Moon, Star, Sunrise, Sun, Flame, Pencil, Lock, Hourglass, Sparkles, ChevronDown, ChevronRight } from "lucide-react";
import { requireViewer } from "@/lib/session";
import { getLang, getT } from "@/lib/i18n";
import { birthUtc, myBirth, kundaliFor } from "@/lib/astro/store";
import { runningDasha } from "@/lib/astro/dasha";
import { guessCity } from "@/lib/astro/cities";
import { BODIES, signOf } from "@/lib/astro/ephem";
import { bodyName, nakshatraName, signName } from "@/lib/astro/names";
import { getMyProfile } from "@/lib/data";
import { pricePaise } from "@/lib/plans";
import { rupees } from "@/lib/fields";
import type { Lang } from "@/lib/i18n-dict";
import { KundaliChart } from "@/components/kundali-chart";
import { BirthForm } from "./birth-form";
import { BabaPanel } from "./baba";
import { KundaliPictureButton, type KundaliPicture } from "./canvas-kundali";
import { bodyShort } from "@/lib/astro/names";
import { cityById } from "@/lib/astro/cities";
import { mangalOf } from "@/lib/astro/koota";
import { mangalClash } from "@/lib/astro/mangal-text";
import { askedToday, askerOf, babaReady, dailyLimit, readingKey, savedReading } from "@/lib/astro/baba";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("kd.title"), robots: { index: false } };
}
export const dynamic = "force-dynamic";

const FOLD = "inline-flex w-fit min-h-9 items-center gap-1.5 cursor-pointer list-none text-sm font-semibold text-rose-ink [&::-webkit-details-marker]:hidden";

export default async function KundaliPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const [{ edit }, v] = await Promise.all([searchParams, requireViewer("/me/kundali")]);
  if (!v.hasProfile) redirect("/me");
  const [t, lang, birth] = await Promise.all([getT(), getLang(), myBirth(v.id)]);
  const k = birth?.place ? kundaliFor(birth.dob, birth) : null;
  const showForm = !k || edit === "1";
  const ready = babaReady();
  const meP = await getMyProfile(v.id);
  const asker = birth ? askerOf(meP?.managed_by, birth.gender) : null;
  const reading = k && birth && v.isRegistered && ready ? await savedReading(v.id, readingKey(birth.dob, birth.time, birth.place, asker), lang) : null;
  const left = Math.max(0, dailyLimit(v) - (v.isRegistered ? await askedToday(v.id) : 0));
  let place = birth?.place ?? "";
  const me = meP;
  if (!place) place = guessCity(me?.city)?.id ?? "";
  // A parent or relative running the profile is asked about the bride or groom, not about themselves.
  const forName = me && me.managed_by !== "self" ? me.full_name.split(" ")[0]! : null;

  const dasha = k && birth ? runningDasha(birthUtc(birth.dob, birth.time), k.chart.lon.moon, new Date()) : null;
  const month = (d: Date) => d.toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", { month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
  const facts: { icon: typeof Moon; label: string; value: string; wide?: boolean }[] | null = k && [
    { icon: Moon, label: t("kd.rashi"), value: signName(k.moonSign, lang) },
    { icon: Star, label: t("kd.nakshatra"), value: `${nakshatraName(k.nakshatra, lang)}, ${t("kd.pada", { n: k.pada })}` },
    ...(k.lagna !== null ? [{ icon: Sunrise, label: t("kd.lagna"), value: signName(k.lagna, lang) }] : []),
    { icon: Sun, label: t("kd.sun"), value: signName(k.sunSign, lang) },
    {
      icon: Flame, label: t("kd.manglik"),
      // One plain word: Yes, No, or Mild when only one of the two ways of checking finds it.
      value: mangalOf(k) === "mild" ? t(k.manglikMoon ? "kd.mildMoon" : "kd.mildLagna") : t(mangalOf(k) === "yes" ? "kd.yes" : "kd.no"),
      wide: true,
    },
    // The running Vimshottari period, worked out in code: the planet "in charge" now and until when.
    ...(dasha ? [{ icon: Hourglass, label: t("kd.dasha"), value: t("kd.dashaNow", { maha: bodyName(dasha.maha.lord, lang), antar: bodyName(dasha.antar.lord, lang), to: month(dasha.antar.to) }), wide: true }] : []),
  ];
  const clash = k ? mangalClash(meP?.manglik, mangalOf(k)) : null;
  // The picture is drawn on the phone, in the reader's language (see ../paper.ts).
  let picture: KundaliPicture | null = null;
  if (k && birth && facts) {
    const hi = lang === "hi", asc = hi ? "लग्न" : "Asc", loc = hi ? "hi-IN" : "en-IN";
    const first = signOf(k.chart.asc ?? k.chart.lon.moon);
    const houses: string[][] = Array.from({ length: 12 }, () => []);
    for (const b of BODIES) houses[(signOf(k.chart.lon[b]) - first + 12) % 12]!.push(bodyShort(b, lang));
    if (k.chart.asc !== null) houses[0]!.unshift(asc);
    const date = new Date(`${birth.dob}T12:00:00Z`).toLocaleDateString(loc, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
    const time = birth.time ? new Date(`2000-01-01T${birth.time}:00Z`).toLocaleTimeString(loc, { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "UTC" }) : t("kd.noTimeShort");
    picture = {
      brand: hi ? "प्रेम सेतु" : "PremSetu", title: t("hk.eyebrow"), name: me?.full_name ?? "", sub: [date, time, hi ? cityById(birth.place)?.hi : cityById(birth.place)?.name].filter(Boolean).join(" · "),
      signs: Array.from({ length: 12 }, (_, h) => ((first + h) % 12) + 1), houses, asc: k.chart.asc !== null ? asc : null,
      facts: facts.map((x) => [x.label, x.value] as [string, string]), footer: t("kd.picFooter"),
    };
  }
  // On a phone the small tiles go two to a row; if one would sit alone, it takes the full row.
  const small = facts ? facts.filter((f) => !f.wide).length : 0;

  return (
    <div className="bg-glow min-h-[60vh]">
      <div className="container-page max-w-3xl pt-2 pb-10 grid gap-6">
        <MeHead back={t("common.back")}
          title={showForm ? (forName ? t("kd.birthTitleFor", { name: forName }) : t("kd.birthTitle")) : forName ? t("kd.titleFor", { name: forName }) : t("kd.title")} />

        {showForm ? (
          <div className="card p-5 md:p-7">
            <BirthForm lang={lang as Lang} strings={pick(lang as Lang, BIRTH_KEYS)} time={birth?.time ?? null} place={place} />
          </div>
        ) : !v.isRegistered ? (
          <div className="card p-6 grid gap-4 justify-items-center text-center">
            <span className="grid place-items-center size-14 rounded-full bg-marigold-soft text-saffron-ink"><Lock size={24} aria-hidden="true" /></span>
            <p className="text-lg font-semibold">{t("kd.locked", { price: rupees(pricePaise("registration")) })}</p>
            <Link href="/membership#registration" className="btn btn-primary btn-lg">{t("pl.payReg", { price: rupees(pricePaise("registration")) })}</Link>
          </div>
        ) : k && (
          <>
            <ul className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {facts!.map((f, i) => (
                <li key={f.label} className={`card p-3.5 grid gap-1 ${f.wide || (small % 2 === 1 && i === small - 1) ? "col-span-2" : ""} ${f.wide ? "sm:col-span-2" : "sm:col-span-1"}`}>
                  <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-muted"><f.icon size={14} className="text-saffron" aria-hidden="true" />{f.label}</span>
                  <span className="font-semibold leading-snug">{f.value}</span>
                </li>
              ))}
            </ul>
            {/* The profile and the chart must not tell a family two different things without a word. */}
            {clash && (
              <p className="notice notice-info -mt-3">
                {t(clash === "yes" ? "kd.saidYes" : "kd.saidNo")} <Link href="/me/edit#manglik" className="font-semibold">{t("kd.saidFix")}</Link>
              </p>
            )}
            {/* One plain line per word, for anyone new to kundalis. Folded: most people know them. */}
            <details className="group -mt-3">
              <summary className={FOLD}>{t("kd.meansQ")}<ChevronDown size={16} aria-hidden="true" className="transition-transform group-open:rotate-180" /></summary>
              <dl className="mt-2 grid gap-1.5 text-sm">
                {(["rashi", "nakshatra", "lagna", "manglik", "dasha"] as const).map((w) => (
                  <div key={w} className="grid grid-cols-[7.5rem_1fr] gap-2">
                    <dt className="font-semibold">{t(`kd.${w}` as Parameters<typeof t>[0])}</dt>
                    <dd className="text-muted">{t(`kd.m.${w}` as Parameters<typeof t>[0])}</dd>
                  </div>
                ))}
              </dl>
              <ListenButton className="btn btn-secondary btn-sm min-h-11 gap-1.5 mt-3"
                text={(["rashi", "nakshatra", "lagna", "manglik", "dasha"] as const).map((w) => `${t(`kd.${w}` as Parameters<typeof t>[0])}: ${t(`kd.m.${w}` as Parameters<typeof t>[0])}`).join(" ")}
                labels={{ listen: t("ls.listen"), stop: t("ls.stop") }} />
            </details>

            <section className="card p-5 grid gap-4" aria-labelledby="chart-h">
              <h2 id="chart-h" className="sr-only">{t("kd.chartLabel")}</h2>
              <KundaliChart chart={k.chart} lang={lang} title={t("kd.chartLabel")} />
              {picture && <KundaliPictureButton data={picture} file="kundali.png" label={t("kd.sendPic")} busy={t("bio.imageBusy")} failed={t("bio.imageFailed")} className="btn btn-primary w-full max-w-[22rem] mx-auto" />}
              {!k.timeKnown && <p className="text-sm text-muted text-center">{t("kd.noTime")}</p>}
              <details className="group">
                <summary className={FOLD}>{t("kd.planets")}<ChevronDown size={16} aria-hidden="true" className="transition-transform group-open:rotate-180" /></summary>
                <ul className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1 text-sm">
                  {BODIES.map((b) => (
                    <li key={b} className="flex justify-between gap-2 border-b border-line/60 py-1">
                      <span className="text-muted">{bodyName(b, lang)}</span>
                      <span className="font-medium">{signName(signOf(k.chart.lon[b]), lang).split(" (")[0]} {Math.floor(k.chart.lon[b] % 30)}°</span>
                    </li>
                  ))}
                </ul>
              </details>
              <Link href="/me/kundali?edit=1" className="btn btn-quiet btn-sm justify-self-start"><Pencil size={14} aria-hidden="true" />{t("kd.edit")}</Link>
            </section>

            {/* The kundali is done: one tap to the people whose Guna Milan with you is highest (members), or to membership. */}
            <Link href={v.isMember ? "/browse?sort=guna" : "/membership"} className="card card-hover p-4 flex items-center gap-3 no-underline text-ink">
              <span className="grid place-items-center size-11 shrink-0 rounded-full bg-marigold-soft text-saffron-ink"><Sparkles size={20} aria-hidden="true" /></span>
              <span className="grid gap-0.5">
                <span className="font-semibold">{t("kd.bestGuna")}</span>
                <span className="text-sm text-muted">{v.isMember ? t("browse.byGuna") : t("gm.locked")}</span>
              </span>
              <ChevronRight size={18} className="ml-auto text-muted" aria-hidden="true" />
            </Link>

            {/* Nothing about Baba until he can answer. */}
            {ready && <BabaPanel strings={pickPrefix(lang as Lang, BABA_PREFIXES, BABA_EXTRA)} left={left} reading={reading} asker={asker} name={forName ?? ""} />}

            <p className="text-sm text-muted text-center">{t("kd.guidance")}</p>
          </>
        )}
      </div>
    </div>
  );
}
