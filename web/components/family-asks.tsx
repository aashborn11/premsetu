import Link from "next/link";
import { BUSINESS } from "@/lib/business";
import { rupees } from "@/lib/fields";
import type { Key, T } from "@/lib/i18n-dict";
import { PLANS, pricePaise } from "@/lib/plans";

/** Home: the four questions every family group asks about a site like this, each answered straight, as the chat it would be. */
export function FamilyAsks({ t }: { t: T }) {
  const asks: { who: Key; q: Key; a: React.ReactNode }[] = [
    { who: "fq.w1", q: "fq.q1", a: t(BUSINESS.idChecks ? "fq.a1" : "st.n1b") },
    { who: "fq.w2", q: "fq.q2", a: t("fq.a2") },
    { who: "fq.w3", q: "fq.q3", a: t("fq.a3") },
    { who: "fq.w4", q: "fq.q4", a: <>{t("fq.a4", { reg: rupees(pricePaise("registration")), plan: rupees(pricePaise("silver")), n: PLANS.silver.months })}{" "}<Link href="/membership" className="chat-link">{t("fq.more")}</Link></> },
  ];
  return (
    <section className="mt-6 bg-action text-white" aria-labelledby="fq-h">
      <div className="container-page grid gap-7 py-10 md:py-14 xl:grid-cols-[17rem_1fr] xl:gap-16">
        <h2 id="fq-h" className="text-[2.1rem] leading-tight text-white max-xl:text-center sm:text-5xl xl:self-center xl:text-[2.9rem]">{t("fq.title")}</h2>
        <dl className="grid gap-x-10 gap-y-6 md:grid-cols-2">
          {asks.map(({ who, q, a }) => (
            <div key={q} className="grid content-start gap-2">
              <dt className="chat chat-in"><span className="chat-who">{t(who)}</span>{t(q)}</dt>
              <dd className="chat chat-out">{a}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
