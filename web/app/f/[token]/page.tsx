import { nameProps } from "@/lib/fields";
import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { Check, Heart, MessagesSquare, X } from "lucide-react";
import { familyAnswerAction, familyNameAction } from "@/app/actions";
import { ANSWERS, familyPage, type Answer } from "@/lib/family";
import { readFamilyCookie } from "@/lib/family-cookie";
import { getLang, getT } from "@/lib/i18n";
import { relLabel, type Key } from "@/lib/i18n-dict";
import { placeText, workText } from "@/lib/words";
import { Portrait } from "@/components/portrait";
import { EmptyState } from "@/components/empty-state";
import { SubmitButton } from "@/components/submit-button";

// The page a family member opens from WhatsApp: no account, big buttons, one answer per person. It shows only what
// any visitor may see of each person; the photo, surname and number stay inside PremSetu.
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("fam.metaTitle"), description: t("fam.metaBody"), robots: { index: false, follow: false }, referrer: "no-referrer" };
}
export const dynamic = "force-dynamic";

const NAMES = ["fam.n1", "fam.n2", "fam.n3", "fam.n4", "fam.n5", "fam.n6"] as const;
const LOOK: Record<Answer, { Icon: typeof Heart; on: string }> = {
  yes: { Icon: Heart, on: "!bg-ok !border-ok !text-white" },
  talk: { Icon: MessagesSquare, on: "!bg-marigold-soft !border-saffron !text-saffron-ink" },
  no: { Icon: X, on: "!bg-sunken !border-line-strong !text-ink" },
};

export default async function FamilyPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ who?: string }> }) {
  const [{ token }, sp, t, lang, jar] = await Promise.all([params, searchParams, getT(), getLang(), cookies()]);
  const me = readFamilyCookie(jar);
  const page = await familyPage(token, me?.key ?? null);

  if (!page) {
    return (
      <div className="bg-glow"><div className="container-narrow max-w-xl py-12"><div className="card px-6">
        <EmptyState art="key" title={t("fam.goneTitle")} actions={<Link href="/" className="btn btn-secondary">{t("fam.home")}</Link>}>{t("fam.goneBody")}</EmptyState>
      </div></div></div>
    );
  }
  const naming = !me || sp.who === "1";
  const done = page.people.filter((p) => p.answer).length;

  return (
    <div className="bg-glow">
      <div className="container-narrow max-w-3xl pt-8 pb-14 grid gap-7">
        <div className="grid gap-2">
          <h1 className="text-[2.2rem] leading-tight md:text-5xl"><span {...nameProps(page.name)}>{t("fam.title", { name: page.name })}</span></h1>
          <p className="text-lg text-muted max-w-[52ch]">{t("fam.lead", { name: page.name })}</p>
        </div>

        {naming ? (
          <section className="card p-5 sm:p-6 grid gap-4" aria-labelledby="who-h">
            <h2 id="who-h" className="text-xl font-bold">{t("fam.who")}</h2>
            <form action={familyNameAction} className="flex flex-wrap gap-2">
              <input type="hidden" name="token" value={token} />
              {NAMES.map((k) => (
                <SubmitButton key={k} name="name" value={t(k)} className="btn btn-secondary btn-lg !min-h-[3.25rem]">{t(k)}</SubmitButton>
              ))}
            </form>
            <form action={familyNameAction} className="flex flex-wrap items-end gap-2">
              <input type="hidden" name="token" value={token} />
              <label className="grid gap-1 grow max-w-xs"><span className="text-sm font-semibold">{t("fam.other")}</span>
                <input name="name" className="input" maxLength={24} required autoComplete="given-name" pattern="[^0-9@/]+" title={t("fam.nameRule")} />
              </label>
              <SubmitButton className="btn btn-primary">{t("fam.start")}</SubmitButton>
            </form>
          </section>
        ) : (
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold" role="status">
            <span>{done === 0 ? t("fam.youAre", { name: me.name }) : done < page.people.length ? t("fam.progress", { name: me.name, n: done, all: page.people.length }) : t("fam.allDone", { name: me.name, owner: page.name })}</span>
            <Link href={`/f/${token}?who=1`} className="text-sm">{t("fam.notYou")}</Link>
          </p>
        )}

        {page.people.length === 0 ? (
          <p className="card p-6 text-lg">{t("fam.empty", { name: page.name })}</p>
        ) : (
          <ul className="grid gap-4">
            {page.people.map((p) => {
              const first = p.name;
              return (
                <li key={p.id} id={`p-${p.id}`} className="card overflow-hidden scroll-mt-24">
                  <div className="flex">
                    <Portrait id={p.id} name={first} className="relative w-24 sm:w-28 shrink-0" textSize="text-[2.2rem]" />
                    <div className="grid min-w-0 flex-1 content-center gap-0.5 p-4 sm:p-5">
                      <h2 className="font-sans text-xl font-bold [overflow-wrap:anywhere]">{first}, {p.age}</h2>
                      {(p.city || p.state) && <p className="text-lg text-muted">{placeText(p.city, p.state, lang)}</p>}
                      <p className="text-lg">{[relLabel(t, p.religion), workText(lang, p.profession, p.gender)].filter(Boolean).join(" · ")}</p>
                      <Link href={`/p/${p.id}`} className="w-fit text-sm font-semibold">{t("fam.more", { name: first })}</Link>
                    </div>
                  </div>
                  {!naming && (
                    <form action={familyAnswerAction} className="grid grid-cols-3 gap-2 border-t border-line p-3 sm:p-4">
                      <input type="hidden" name="token" value={token} />
                      <input type="hidden" name="person" value={p.id} />
                      {ANSWERS.map((a) => {
                        const { Icon, on } = LOOK[a], mine = p.answer === a;
                        return (
                          <SubmitButton key={a} name="answer" value={a} pressed={mine} pending="…" label={t(`fam.${a}For` as Key, { name: first })}
                            className={`btn btn-secondary btn-wrap !min-h-14 !px-2 !gap-1.5 leading-tight ${mine ? on : ""}`}>
                            {mine ? <Check size={18} strokeWidth={3} aria-hidden="true" /> : <Icon size={18} aria-hidden="true" />}{t(`fam.${a}` as Key)}
                          </SubmitButton>
                        );
                      })}
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <p className="text-muted">{t("fam.private", { name: page.name })}</p>
      </div>
    </div>
  );
}
