import type { Metadata } from "next";
import { Toran } from "@/components/festive";
import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, Languages, LockKeyhole, ShieldCheck, UserPlus } from "lucide-react";
import { BUSINESS } from "@/lib/business";
import { getT } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("footer.aboutUs"), description: t("ab.lead") };
}

const ABOUT_ART = ["arjun", "aditi", "rohan"];

export default async function AboutPage() {
  const t = await getT();
  const promises = [
    { icon: UserPlus, text: t("ab.p1") },
    { icon: ShieldCheck, text: t("ab.p2") },
    { icon: BadgeCheck, text: t("ab.p3") },
    { icon: LockKeyhole, text: t("ab.p4") },
    { icon: Languages, text: t("ab.p5") },
  ];
  return (
    <>
    <Toran id="pg-toran" className="opacity-80" />
    <div className="container-narrow max-w-3xl pt-6 pb-12 md:pt-8 grid gap-8">
      <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div className="grid gap-3">
          <h1 className="text-3xl md:text-4xl font-semibold">{t("ab.title")}</h1>
          <p className="text-lg text-muted">{t("ab.lead")}</p>
        </div>
        {/* Illustrated sample people (see CREDITS.md), the same arched windows as the home page. */}
        <figure aria-hidden="true" className="flex items-end gap-2.5 justify-self-start sm:justify-self-end">
          {ABOUT_ART.map((name, i) => (
            <span
              key={name}
              className={`relative block overflow-hidden rounded-t-full border-4 border-surface outline outline-1 outline-saffron/45 shadow-[var(--shadow-card)] ${i === 1 ? "w-24 aspect-[3/5]" : "w-20 aspect-[3/4.3]"}`}
            >
              <Image src={`/art/${name}.webp`} alt="" fill sizes="6rem" className="object-cover object-top" />
            </span>
          ))}
        </figure>
      </div>

      <section className="grid gap-2" aria-labelledby="why">
        <h2 id="why" className="text-xl font-semibold">{t("ab.whyTitle")}</h2>
        <p className="text-muted">{t("ab.why")}</p>
      </section>

      <section className="grid gap-3" aria-labelledby="promises">
        <h2 id="promises" className="text-xl font-semibold">{t("ab.promises")}</h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {promises.map(({ icon: Icon, text }) => (
            <li key={text} className="card px-4 py-3 flex items-center gap-3 font-medium">
              <span className="grid place-items-center size-9 shrink-0 rounded-full bg-rose-soft text-rose" aria-hidden="true">
                <Icon size={18} />
              </span>
              {text}
            </li>
          ))}
        </ul>
      </section>

      {/* The owner's details stay exactly as they were. */}
      <section className="card p-6 grid gap-2" aria-labelledby="who">
        <h2 id="who" className="text-xl font-semibold">{t("ab.who")}</h2>
        <p>
          PremSetu is run by <strong>{BUSINESS.owner}</strong>, sole proprietor, trading as {BUSINESS.trade}, from{" "}
          {BUSINESS.address}.
        </p>
        <p>
          Email <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a> · Phone {BUSINESS.phone} ({BUSINESS.hours})
        </p>
      </section>

      <nav aria-label={t("ab.more")} className="flex flex-wrap gap-2">
        {([
          ["/safety", t("footer.safety")],
          ["/contact", t("footer.contact")],
          ["/terms", t("footer.terms")],
          ["/privacy", t("footer.privacy")],
          ["/refund", t("footer.refund")],
          ["/delivery", t("footer.delivery")],
        ] as [string, string][]).map(([href, label]) => (
          <Link key={href} href={href} className="chip chip-sm no-underline">{label}</Link>
        ))}
      </nav>
    </div>
    </>
  );
}
