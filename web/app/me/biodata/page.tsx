import { bioAstro } from "./astro";
import QRCode from "qrcode";
import { siteUrl } from "@/lib/env";
import { refText } from "@/lib/ref";
import type { Metadata } from "next";
import Link from "next/link";
import { MeHead } from "@/components/me-head";
import { redirect } from "next/navigation";
import { CalendarDays, Clock, Phone } from "lucide-react";
import { getMyProfile } from "@/lib/data";
import { requireViewer } from "@/lib/session";
import { getLang, getT } from "@/lib/i18n";
import type { Key } from "@/lib/i18n-dict";
import { forGender, phoneLabel, nameProps } from "@/lib/fields";
import { placeText } from "@/lib/words";
import { Avatar } from "@/components/avatar";
import { PrintButton } from "./print-button";
import { BiodataPictureButton } from "./canvas-image";
import { initialsOf, tone } from "@/components/portrait";
import { bioGroups } from "./groups";
import { Toran } from "@/components/festive";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("bio.title"), robots: { index: false } };
}

/** A one-page biodata of your own profile, the way families pass them around: print it or save it as a PDF.
    Only your own details; your phone number, date of birth and birth time only when you switch them on. */
// Section heads: a small marigold diamond and spaced capitals, like printed biodata.
const HEAD = "flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-saffron-ink before:size-2 before:rotate-45 before:bg-saffron before:content-['']";

export default async function BiodataPage({ searchParams }: { searchParams: Promise<{ phone?: string; dob?: string; birth?: string }> }) {
  const [q, v] = await Promise.all([searchParams, requireViewer("/me/biodata")]);
  const p = await getMyProfile(v.id);
  if (!p) redirect("/me");
  const t = await getT();
  const showPhone = q.phone === "1" && !!p.phone;
  const show = { dob: q.dob === "1", birth: q.birth === "1" };
  const qr = `data:image/svg+xml;base64,${Buffer.from(await QRCode.toString(`${siteUrl().replace(/\/$/, "")}/p/${p.id}`, { type: "svg", margin: 1, errorCorrectionLevel: "M" })).toString("base64")}`;
  const lang = await getLang();
  const astro = await bioAstro(v.id, lang);
  const groups = bioGroups(t, p, astro, lang, show);
  // Switches for what families ask for and not everyone wants to pass around. Each keeps the others as they are.
  const flip = (k: "phone" | "dob" | "birth") => {
    const on = { phone: q.phone, dob: q.dob, birth: q.birth, [k]: q[k] === "1" ? undefined : "1" };
    const qs = Object.entries(on).filter(([, x]) => x === "1").map(([n]) => `${n}=1`).join("&");
    return qs ? `/me/biodata?${qs}` : "/me/biodata";
  };
  const switches = [
    ...(p.phone ? [{ k: "phone" as const, on: showPhone, label: t("bio.phoneOn"), Icon: Phone }] : []),
    { k: "dob" as const, on: show.dob, label: t("bio.dobOn"), Icon: CalendarDays },
    ...(astro ? [{ k: "birth" as const, on: show.birth, label: t("bio.birthOn"), Icon: Clock }] : []),
  ];
  const fileName = `biodata-${(p.full_name.trim().split(/\s+/)[0] ?? "").toLowerCase().replace(/[^a-z0-9-]/g, "") || "premsetu"}.png`;
  // The picture is drawn on the phone, in the reader's language (see ../paper.ts).
  const prompt = (p.prompts ?? [])[0];
  const picture = {
    name: p.full_name, sub: [`${p.age}`, placeText(p.city, p.state, lang)].filter(Boolean).join(" · "),
    phone: showPhone ? phoneLabel(p.phone) : null, id: `${t("ref.line")} ${refText(p.ref)}`,
    about: p.about, prompt: prompt ? { q: forGender(t(`pq.${prompt.q}` as Key), p.gender), a: prompt.a } : null, groups,
    photo: p.photo_path ? `/api/photo/${p.id}?own=1&v=${encodeURIComponent(p.updated_at)}` : null, initials: initialsOf(p.full_name), tone: tone(p.id),
    qr: await QRCode.toDataURL(`${siteUrl().replace(/\/$/, "")}/p/${p.id}`, { margin: 1, width: 240, errorCorrectionLevel: "M" }),
    brand: lang === "hi" ? "प्रेम सेतु" : "PremSetu", biodata: t("bio.title"), scan: t("bio.scan"), footer: `${siteUrl().replace(/^https?:\/\//, "").replace(/\/$/, "")}`,
  };

  return (
    <div className="container-narrow max-w-3xl pt-6 pb-10 grid gap-5">
      <MeHead back={t("common.back")} title={t("bio.title")} className="print:hidden" />
      <div className="grid gap-2 sm:flex sm:flex-wrap sm:items-center print:hidden [&>*]:justify-center [&>*]:whitespace-normal [&>*]:text-center [&_svg]:shrink-0">
        <BiodataPictureButton data={picture} file={fileName} label={t("bio.image")} busy={t("bio.imageBusy")} failed={t("bio.imageFailed")} />
        <PrintButton label={t("bio.print")} />
      </div>
      <fieldset className="grid gap-2 print:hidden">
        <legend className="text-sm font-bold mb-2">{t("bio.add")}</legend>
        <div className="flex flex-wrap gap-2">
          {switches.map(({ k, on, label, Icon }) => (
            <Link key={k} href={flip(k)} replace scroll={false} role="switch" aria-checked={on}
              className={`chip no-underline ${on ? "!border-rose bg-rose-soft text-rose-ink" : "text-ink"}`}>
              <Icon size={15} aria-hidden="true" />{label}
            </Link>
          ))}
        </div>
        <p className="hint">{t("bio.addHint")}</p>
      </fieldset>

      <article className="bio-sheet card relative overflow-hidden px-6 pb-6 pt-16 md:px-9 md:pb-9 md:pt-16 grid gap-6" aria-labelledby="bio-name">
        {/* A thin gold inner frame and a toran across the top: it reads as a biodata families pass around, not a form. */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-2 rounded-[16px] border border-gold/70" />
        <Toran id="bio-toran" className="absolute inset-x-0 top-0" />
        <header className="flex items-center gap-5 border-b border-gold/50 pb-5">
          <Avatar id={p.id} name={p.full_name} showPhoto={!!p.photo_path} size={104} rounded="card" version={p.updated_at} alt={t("sc.photoOf", { name: p.full_name })} />
          <div className="grid gap-1 min-w-0">
            <p className="text-sm font-bold text-rose-ink">{t("bio.title")}</p>
            <h2 id="bio-name" className="text-3xl font-semibold leading-tight [overflow-wrap:anywhere]"><span {...nameProps(p.full_name)}>{p.full_name}</span></h2>
            <p className="text-muted">{[`${p.age}`, placeText(p.city, p.state, await getLang())].filter(Boolean).join(" · ")}</p>
            <p className="text-sm text-muted">{t("ref.line")} <span className="font-semibold text-ink tracking-wide">{refText(p.ref)}</span></p>
            {showPhone && <p className="font-semibold flex items-center gap-1.5"><Phone size={15} aria-hidden="true" />{phoneLabel(p.phone)}</p>}
          </div>
        </header>
        {p.about && (
          <section className="grid gap-1.5" aria-labelledby="bio-about">
            <h3 id="bio-about" className={HEAD}>{t("p.about")}</h3>
            <p className="whitespace-pre-line">{p.about}</p>
          </section>
        )}
        {groups.map(({ title, rows }) => (
            <section key={title} className="grid gap-2 break-inside-avoid">
              <h3 className={HEAD}>{title}</h3>
              <dl className="grid sm:grid-cols-2 print:grid-cols-2 gap-x-6 gap-y-2">
                {rows.map(([k, val]) => (
                  <div key={k} className="grid grid-cols-[8.5rem_1fr] gap-2 border-b border-line/60 pb-1.5">
                    <dt className="text-muted">{k}</dt><dd className="font-medium">{val}</dd>
                  </div>
                ))}
              </dl>
            </section>
        ))}
        {(p.prompts ?? []).length > 0 && (
          <section className="grid gap-3 break-inside-avoid">
            {(p.prompts ?? []).map((x) => (
              <figure key={x.q} className="grid gap-0.5">
                <figcaption className="text-sm font-bold text-rose-ink">{forGender(t(`pq.${x.q}` as Key), p.gender)}</figcaption>
                <blockquote>{x.a}</blockquote>
              </figure>
            ))}
          </section>
        )}
        <footer className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted border-t border-gold/50 pt-3">
          <span className="flex items-center gap-3">
            {/* A printed biodata travels by hand: the code opens this profile on PremSetu. */}
            {/* eslint-disable-next-line @next/next/no-img-element -- small inline QR code */}
            <img src={qr} alt="" width={72} height={72} className="size-[72px] rounded-md bg-white" />
            <span className="grid gap-0.5"><span className="font-semibold text-ink text-sm">{t("bio.scan")}</span><span>{refText(p.ref)}</span></span>
          </span>
          <span className="font-display text-base text-rose-ink" lang="hi">रिश्तों का प्रेम सेतु</span>
        </footer>
      </article>
    </div>
  );
}
