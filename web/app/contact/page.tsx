import type { Metadata } from "next";
import { Toran } from "@/components/festive";
import Link from "next/link";
import { ChevronDown, Mail, MapPin, Phone, ShieldAlert } from "lucide-react";
import { BUSINESS } from "@/lib/business";
import { getT } from "@/lib/i18n";
import { ContactTopics } from "@/components/contact-topics";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("ct.title"), description: t("ct.lead") };
}

const EMAIL = BUSINESS.email;
const PHONE = BUSINESS.phone;

export default async function ContactPage() {
  const t = await getT();
  return (
    <>
    <Toran id="pg-toran" className="opacity-80" />
    <div className="container-narrow max-w-3xl pt-6 pb-12 md:pt-8 grid gap-8">
      <div className="grid gap-2">
        <h1 className="text-3xl md:text-4xl font-semibold">{t("ct.title")}</h1>
      </div>

      <ContactTopics email={EMAIL} title={t("ct.topicTitle")} cta={t("ct.topicCta")}
        topics={([1, 2, 3, 4] as const).map((n) => ({ label: t(`ct.tp${n}`), subject: t(`ct.tp${n}s`), body: t(`ct.tp${n}b`) }))} />

      <div className="grid gap-3 sm:grid-cols-2">
        <a href={`mailto:${EMAIL}`} className="card p-5 grid gap-1 no-underline text-ink hover:border-rose" aria-labelledby="c-email">
          <span id="c-email" className="font-semibold flex gap-2 items-center"><Mail size={18} aria-hidden="true" /> {t("ct.email")}</span>
          <span className="font-medium break-all text-rose">{EMAIL}</span>
          <span className="text-sm text-muted">{t("ct.emailHint")}</span>
        </a>
        <a href={`tel:${PHONE.replace(/\s/g, "")}`} className="card p-5 grid gap-1 no-underline text-ink hover:border-rose" aria-labelledby="c-phone">
          <span id="c-phone" className="font-semibold flex gap-2 items-center"><Phone size={18} aria-hidden="true" /> {t("ct.phone")}</span>
          <span className="font-medium text-rose">{PHONE}</span>
          <span className="text-sm text-muted">{BUSINESS.hours}.</span>
        </a>
        <section className="card p-5 grid gap-1 sm:col-span-2" aria-labelledby="c-addr">
          <h2 id="c-addr" className="font-semibold flex gap-2 items-center"><MapPin size={18} aria-hidden="true" /> {t("ct.address")}</h2>
          <address className="not-italic">
            {BUSINESS.owner} (proprietor, {BUSINESS.trade})<br />
            {BUSINESS.addressLines[0]}<br />
            {BUSINESS.addressLines[1]}
          </address>
        </section>
      </div>

      <details className="card group">
        <summary className="flex items-center gap-3 px-5 py-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
          <ShieldAlert size={18} aria-hidden="true" className="shrink-0" />
          <span className="grid flex-1">
            <span className="font-semibold">{t("ct.grievance")}</span>
            <span className="text-sm text-muted">{t("ct.grievanceSub")}</span>
          </span>
          <ChevronDown size={18} aria-hidden="true" className="text-muted transition-transform group-open:rotate-180" />
        </summary>
        <div className="px-5 pb-5 grid gap-2">
          <p className="text-muted">
            Under the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021, and the Digital
            Personal Data Protection Act, 2023, you can raise a complaint about content or your data with:
          </p>
          <dl className="facts">
            <dt>Name</dt><dd>{BUSINESS.owner}</dd>
            <dt>Email</dt><dd><a href={`mailto:${EMAIL}`}>{EMAIL}</a></dd>
            <dt>Phone</dt><dd>{PHONE}</dd>
          </dl>
          <p>We acknowledge complaints within 24 hours and resolve them within 15 days. If you are not satisfied with our answer about your personal data, you may complain to the Data Protection Board of India.</p>
        </div>
      </details>

      <div className="grid gap-3">
        <p className="text-muted">{t("ct.worried")} <Link href="/safety">{t("footer.safety")}</Link></p>
        <nav aria-label={t("footer.legal")} className="flex flex-wrap gap-2">
          {([
            ["/privacy", t("footer.privacy")],
            ["/terms", t("footer.terms")],
            ["/refund", t("footer.refund")],
            ["/delivery", t("footer.delivery")],
          ] as [string, string][]).map(([href, label]) => (
            <Link key={href} href={href} className="chip chip-sm no-underline">{label}</Link>
          ))}
        </nav>
      </div>
    </div>
    </>
  );
}
