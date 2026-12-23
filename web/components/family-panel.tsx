import { Check, MessagesSquare, X } from "lucide-react";
import { endFamilyLinkAction, openFamilyLinkAction } from "@/app/actions";
import type { FamilyVote } from "@/lib/family";
import type { T, Key } from "@/lib/i18n-dict";
import { AskFamilyButton } from "./ask-family-button";
import { ConfirmButton } from "./confirm-button";

/** On the shortlist: ask the family with one link, and see who has answered. */
export function FamilyPanel({ t, link, voters }: { t: T; link: { token: string; expires_at: string } | null; voters: string[] }) {
  return (
    <section id="family" className="rounded-[20px] bg-marigold-soft/70 p-5 sm:p-6 grid gap-3 scroll-mt-24 md:grid-cols-[1fr_auto] md:items-center md:gap-8" aria-labelledby="fam-h">
      <div className="grid gap-1">
        <h2 id="fam-h" className="text-2xl">{t("fam.askTitle")}</h2>
        <p className="max-w-[56ch]">{voters.length ? t(voters.length === 1 ? "fam.answered1" : "fam.answeredN", { names: voters.join(", ") }) : t(link ? "fam.waiting" : "fam.askBody")}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <AskFamilyButton path={link ? `/f/${link.token}` : null} open={openFamilyLinkAction}
          s={{ label: t(link ? "fam.sendAgain" : "fam.send"), text: t("fam.shareText"), copied: t("fam.copied"), wa: t("share.wa"), busy: t("common.wait2"), failed: t("fam.failed") }} />
        {link && (
          <form action={endFamilyLinkAction}>
            <ConfirmButton className="btn btn-quiet" confirm={t("fam.endSure")}>{t("fam.end")}</ConfirmButton>
          </form>
        )}
      </div>
    </section>
  );
}

const TONE = { yes: ["bg-ok-soft text-ok", Check], talk: ["bg-marigold-soft text-saffron-ink", MessagesSquare], no: ["bg-sunken text-muted", X] } as const;

/** What the family said about one person: "Mummy: yes". */
export function FamilyAnswers({ t, votes, className = "" }: { t: T; votes: FamilyVote[] | undefined; className?: string }) {
  if (!votes?.length) return null;
  return (
    <ul className={`flex flex-wrap gap-1.5 ${className}`} aria-label={t("fam.said")}>
      {votes.map((v, i) => {
        const [tone, Icon] = TONE[v.answer];
        return (
          <li key={i} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.8rem] font-bold ${tone}`}>
            <Icon size={13} strokeWidth={2.8} aria-hidden="true" />{v.voter}<span className="sr-only">: {t(`fam.${v.answer}` as Key)}</span>
          </li>
        );
      })}
    </ul>
  );
}
