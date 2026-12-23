import type { Metadata } from "next";
import { EDIT_KEYS, EDIT_PREFIXES } from "@/lib/i18n-keys";
import { CITY_NAMES, WORK_NAMES } from "@/lib/words";
import { MeHead } from "@/components/me-head";
import { redirect } from "next/navigation";
import { extraPhotos, getMyProfile, MAX_EXTRA_PHOTOS, missingFields, myReviewReply, NEEDED_FIELDS, type NeededField } from "@/lib/data";
import { removeExtraPhotoAction } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { ExtraPhotoForm } from "./extra-photo-form";
import { requireViewer } from "@/lib/session";
import { Avatar } from "@/components/avatar";
import { PhotoForm } from "./photo-form";
import { ProfileForm } from "./profile-form";
import { PromptsForm } from "./prompts-form";
import { MessageSquareQuote, Plus } from "lucide-react";
import { ReviewReplyCard } from "@/components/review-reply";
import { getLang, getT } from "@/lib/i18n";
import { pickPrefix, listText } from "@/lib/i18n-dict";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("ed.title"), robots: { index: false } };
}
export const dynamic = "force-dynamic";

export default async function EditPage({ searchParams }: { searchParams: Promise<{ welcome?: string; incomplete?: string }> }) {
  const [{ welcome, incomplete }, v] = await Promise.all([searchParams, requireViewer("/me/edit")]);
  const p = await getMyProfile(v.id);
  if (!p) redirect("/me");
  const missing = missingFields(p);
  const extras = await extraPhotos(v.id, v.id);
  const reply = p.status === "draft" ? await myReviewReply(v.id) : null;
  const [t, lang] = [await getT(), await getLang()];
  const editS = pickPrefix(lang, EDIT_PREFIXES, EDIT_KEYS);
  const str = (x: unknown) => (x == null ? "" : String(x));
  const defaults = {
    fullName: p.full_name, managedBy: p.managed_by, phone: str(p.phone)?.replace(/^\+91/, ""), maritalStatus: p.marital_status,
    heightCm: str(p.height_cm), religion: str(p.religion), community: str(p.community), motherTongue: str(p.mother_tongue),
    familyType: str(p.family_type), fatherWork: str(p.father_work), motherWork: str(p.mother_work),
    brothers: str(p.brothers), sisters: str(p.sisters), diet: str(p.diet), manglik: str(p.manglik), smokes: str(p.smokes), drinks: str(p.drinks), moves: str(p.moves), city: str(p.city), state: str(p.state),
    education: str(p.education), profession: str(p.profession), annualIncomeLakh: str(p.annual_income_lakh), about: str(p.about),
  };

  return (
    <div className="container-narrow max-w-3xl pt-6 pb-10 grid gap-6">
      <MeHead back={t("common.back")}
        title={welcome ? t("ed.welcome") : p.managed_by !== "self" ? t("ed.titleFor", { name: p.full_name.split(" ")[0]! }) : t("ed.title")}
        lead={p.status === "approved" ? t("ed.live") : undefined} />

      <nav aria-label={t("ed.jump")} className="sticky top-[4.25rem] z-20 -mx-1 px-1 py-2 bg-page/90 backdrop-blur flex gap-2 overflow-x-auto">
        {([["#photo-h", t("ed.photo")], ...(p.photo_path ? [["#more-h", t("ed.more")]] : []), ["#details", t("ed.details")], ["#prompts-h", t("pq.title")]] as [string, string][]).map(([href, label]) => (
          <a key={href} href={href} className="chip chip-sm shrink-0 no-underline text-ink">{label}</a>
        ))}
      </nav>

      {reply && <ReviewReplyCard reply={reply} editedAt={p.updated_at} ready={!missing.length} />}

      {missing.length > 0 && p.status === "draft" && (() => {
        // What is left before review, as a checklist: progress, then one chip per missing field that
        // jumps to it (the photo chip goes to the photo section; its file input is hidden in the drop zone).
        const target: Record<NeededField, string> = {
          religion: "religion", mother_tongue: "motherTongue", city: "city", state: "state", education: "education",
          profession: "profession", height_cm: "heightCm", about: "about", photo_path: "photo-h",
        };
        const done = NEEDED_FIELDS.length - missing.length;
        return (
          <section className={`card p-5 grid gap-3 border-t-4 ${incomplete ? "border-t-warn" : "border-t-rose"}`} aria-labelledby="todo-h">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="todo-h" className="font-sans tracking-normal font-bold text-lg">{t("ed.todoTitle")}</h2>
              <span className="text-sm font-semibold text-muted shrink-0">{t("ed.todoCount", { done, total: NEEDED_FIELDS.length })}</span>
            </div>
            <div className="h-2 rounded-full bg-sunken overflow-hidden" role="progressbar" aria-label={t("ed.todoTitle")}
              aria-valuemin={0} aria-valuemax={NEEDED_FIELDS.length} aria-valuenow={done}>
              <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${Math.max(4, (done / NEEDED_FIELDS.length) * 100)}%` }} />
            </div>
            <p className="text-sm text-muted">{t("ed.todoBody")}</p>
            <ul className="flex flex-wrap gap-2" aria-label={t("ed.todoLeft")}>
              {missing.map((k) => (
                <li key={k}>
                  <a href={`#${target[k]}`} className="chip chip-sm no-underline text-ink">
                    <Plus size={14} aria-hidden="true" /><span className="inline-block first-letter:uppercase">{listText(t, [k])}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        );
      })()}

      <section className="card p-5 md:p-7 grid gap-4 sm:grid-cols-[auto_1fr] items-start" aria-labelledby="photo-h">
        <div className="grid gap-3 justify-items-center sm:justify-items-start">
          <Avatar id={p.id} name={p.full_name} showPhoto={!!p.photo_path} size={132} rounded="card" version={p.updated_at} alt={t("sc.photoOf", { name: p.full_name })} />
        </div>
        <div className="grid gap-3">
          <h2 id="photo-h" className="scroll-mt-12 text-lg font-semibold">{t("ed.photo")}</h2>
          <PhotoForm hasPhoto={!!p.photo_path} strings={editS} />
        </div>
      </section>

      {p.photo_path && (
        <section className="card p-5 md:p-7 grid gap-4" aria-labelledby="more-h">
          <div className="grid gap-1">
            <h2 id="more-h" className="scroll-mt-12 text-lg font-semibold">{t("ed.more")} <span className="text-muted font-normal">({extras.length}/{MAX_EXTRA_PHOTOS})</span></h2>
            <p className="hint">{t("ed.moreHint")}</p>
          </div>
          <div className="flex flex-wrap items-start gap-3">
          {extras.length > 0 && (
            <ul className="flex flex-wrap gap-3">
              {extras.map((pid, i) => (
                <li key={pid} className="grid gap-1 justify-items-center">
                  {/* eslint-disable-next-line @next/next/no-img-element -- private, access-checked image */}
                  <img src={`/api/photo/${p.id}?p=${pid}`} alt={t("p.photoN", { n: i + 2, name: p.full_name })} width={96} height={96}
                    className="rounded-[10px] object-cover bg-sunken" style={{ width: 96, height: 96 }} />
                  <form action={removeExtraPhotoAction}>
                    <input type="hidden" name="id" value={pid} />
                    <SubmitButton className="btn btn-quiet text-sm" pending="…">
                      <span aria-hidden="true">{t("common.remove")}</span><span className="sr-only">{t("ed.removeThis", { n: i + 2 })}</span>
                    </SubmitButton>
                  </form>
                </li>
              ))}
            </ul>
          )}
          <ExtraPhotoForm strings={editS} full={extras.length >= MAX_EXTRA_PHOTOS} />
          </div>
        </section>
      )}

      <section id="details" className="scroll-mt-12" aria-label={t("ed.details")}>
        <ProfileForm d={defaults} lang={lang} lists={{ city: CITY_NAMES, work: WORK_NAMES }} strings={editS} />
      </section>

      <section className="card p-5 md:p-7 grid gap-4" aria-labelledby="prompts-h">
        <div className="grid gap-1">
          <h2 id="prompts-h" className="scroll-mt-12 text-2xl font-semibold flex items-center gap-2">
            <span className="icon-tile size-9"><MessageSquareQuote size={17} aria-hidden="true" /></span>{t("pq.title")}
          </h2>
          <p className="text-muted">{t("pq.lead")}</p>
        </div>
        <PromptsForm strings={editS} prompts={p.prompts ?? []} />
      </section>
    </div>
  );
}
