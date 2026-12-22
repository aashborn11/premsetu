import { bioAstro } from "./astro";
import QRCode from "qrcode";
import { siteUrl } from "@/lib/env";
import { refText } from "@/lib/ref";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Phone } from "lucide-react";
import { getMyProfile } from "@/lib/data";
import { requireViewer } from "@/lib/session";
import { getLang, getT } from "@/lib/i18n";
import type { Key } from "@/lib/i18n-dict";
import { phoneLabel, placeText } from "@/lib/fields";
import { Avatar } from "@/components/avatar";
import { PrintButton } from "./print-button";
import { ShareImageButton } from "./share-image";
import { CanvasImageButton } from "./canvas-image";
import { initialsOf, tone } from "@/components/portrait";
import { bioGroups } from "./groups";
import { Toran } from "@/components/festive";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("bio.title"), robots: { index: false } };
}

/** A one-page biodata of your own profile, the way families pass them around: print it or save it as a PDF.
    Only your own details, and your phone number only when you switch it on. */
// Section heads: a small marigold diamond and spaced capitals, like printed biodata.
const HEAD = "flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-saffron-ink before:size-2 before:rotate-45 before:bg-saffron before:content-['']";

export default async function BiodataPage({ searchParams }: { searchParams: Promise<{ phone?: string }> }) {
  const [{ phone: withPhone }, v] = await Promise.all([searchParams, requireViewer("/me/biodata")]);
  const p = await getMyProfile(v.id);
  if (!p) redirect("/me");
  const t = await getT();
  const showPhone = withPhone === "1" && !!p.phone;
  const qr = `data:image/svg+xml;base64,${Buffer.from(await QRCode.toString(`${siteUrl().replace(/\/$/, "")}/p/${p.id}`, { type: "svg", margin: 1, errorCorrectionLevel: "M" })).toString("base64")}`;
  const lang = await getLang();
  const groups = bioGroups(t, p, await bioAstro(v.id, lang), lang);
  const fileName = `biodata-${(p.full_name.trim().split(/\s+/)[0] ?? "").toLowerCase().replace(/[^a-z0-9-]/g, "") || "premsetu"}.png`;
  // Hindi: the picture is drawn on the phone, which joins Devanagari letters correctly (the server's renderer cannot).
  const prompt = (p.prompts ?? [])[0];
  const picture = lang === "hi" ? {
    name: p.full_name, sub: [`${p.age}`, placeText(p.city, p.state, lang)].filter(Boolean).join(" · "),
    phone: showPhone ? phoneLabel(p.phone) : null, id: `${t("ref.line")} ${refText(p.ref)}`,
    about: p.about, prompt: prompt ? { q: t(`pq.${prompt.q}` as Key), a: prompt.a } : null, groups,
    photo: p.photo_path ? `/api/photo/${p.id}?v=${encodeURIComponent(p.updated_at)}` : null, initials: initialsOf(p.full_name), tone: tone(p.id),
    qr: await QRCode.toDataURL(`${siteUrl().replace(/\/$/, "")}/p/${p.id}`, { margin: 1, width: 240, errorCorrectionLevel: "M" }),
    brand: "प्रेम सेतु", biodata: t("bio.title"), scan: t("bio.scan"), footer: `PremSetu · ${siteUrl().replace(/^https?:\/\//, "").replace(/\/$/, "")}`,
  } : null;

  return (
    <div className="container-narrow max-w-3xl py-10 grid gap-5">
      <div className="grid gap-2 print:hidden">
        <Link href="/me" className="text-sm">{t("common.back")}</Link>
        <h1 className="text-3xl font-semibold">{t("bio.title")}</h1>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center print:hidden [&>*:first-child]:col-span-2 [&>*]:justify-center [&>*]:whitespace-normal [&>*]:text-center [&_svg]:shrink-0">
        {picture
          ? <CanvasImageButton data={picture} file={fileName} label={t("bio.image")} busy={t("bio.imageBusy")} />
          : <ShareImageButton href={`/me/biodata/image${showPhone ? "?phone=1" : ""}`} file={fileName} label={t("bio.image")} busy={t("bio.imageBusy")} />}
        <PrintButton label={t("bio.print")} />
        {p.phone && (
          <Link href={showPhone ? "/me/biodata" : "/me/biodata?phone=1"} replace scroll={false} role="switch" aria-checked={showPhone}
            className={`chip no-underline ${showPhone ? "!border-rose bg-rose-soft text-rose-ink" : "text-ink"}`}>
            <Phone size={15} aria-hidden="true" />{t("bio.phoneOn")}
          </Link>
        )}
      </div>

      <article className="bio-sheet card relative overflow-hidden px-6 pb-6 pt-16 md:px-9 md:pb-9 md:pt-16 grid gap-6" aria-labelledby="bio-name">
        {/* A thin gold inner frame and a toran across the top: it reads as a biodata families pass around, not a form. */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-2 rounded-[16px] border border-gold/70" />
        <Toran id="bio-toran" className="absolute inset-x-0 top-0" />
        <header className="flex items-center gap-5 border-b border-gold/50 pb-5">
          <Avatar id={p.id} name={p.full_name} showPhoto={!!p.photo_path} size={104} rounded="card" version={p.updated_at} alt={t("sc.photoOf", { name: p.full_name })} />
          <div className="grid gap-1 min-w-0">
            <p className="text-sm font-bold text-rose-ink">{t("bio.title")}</p>
            <h2 id="bio-name" className="text-3xl font-semibold leading-tight">{p.full_name}</h2>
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
                <figcaption className="text-sm font-bold text-rose-ink">{t(`pq.${x.q}` as Key)}</figcaption>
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
