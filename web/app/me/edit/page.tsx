import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getMyProfile, missingFields } from "@/lib/data";
import { requireViewer } from "@/lib/session";
import { Avatar } from "@/components/avatar";
import { PhotoForm } from "./photo-form";
import { ProfileForm } from "./profile-form";
import { getLang, getT } from "@/lib/i18n";
import { listText } from "@/lib/i18n-dict";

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
  const [t, lang] = [await getT(), await getLang()];
  const str = (x: unknown) => (x == null ? "" : String(x));
  const defaults = {
    fullName: p.full_name, managedBy: p.managed_by, phone: str(p.phone)?.replace(/^\+91/, ""), maritalStatus: p.marital_status,
    heightCm: str(p.height_cm), religion: str(p.religion), community: str(p.community), motherTongue: str(p.mother_tongue),
    familyType: str(p.family_type), diet: str(p.diet), manglik: str(p.manglik), city: str(p.city), state: str(p.state),
    education: str(p.education), profession: str(p.profession), annualIncomeLakh: str(p.annual_income_lakh), about: str(p.about),
  };

  return (
    <div className="container-narrow max-w-3xl py-10 grid gap-6">
      <div className="grid gap-2">
        <Link href="/me" className="text-sm">{t("common.back")}</Link>
        <h1 className="text-3xl font-semibold">{welcome ? t("ed.welcome") : t("ed.title")}</h1>
        {p.status === "approved" && (
          <p className="text-muted">{t("ed.live")}</p>
        )}
      </div>

      {(incomplete || welcome) && missing.length > 0 && (
        <p className="notice notice-warn">{t("ed.toSend", { fields: listText(t, missing) })}</p>
      )}

      <section className="card p-5 md:p-7 grid gap-4 sm:grid-cols-[auto_1fr] items-start" aria-labelledby="photo-h">
        <Avatar id={p.id} name={p.full_name} showPhoto={!!p.photo_path} size={112} rounded="card" version={p.updated_at} alt={t("sc.photoOf", { name: p.full_name })} />
        <div className="grid gap-3">
          <h2 id="photo-h" className="text-lg font-semibold">{t("ed.photo")}</h2>
          <PhotoForm hasPhoto={!!p.photo_path} lang={lang} />
        </div>
      </section>

      <section className="card p-5 md:p-7" aria-label={t("ed.details")}>
        <ProfileForm d={defaults} lang={lang} />
      </section>
    </div>
  );
}
