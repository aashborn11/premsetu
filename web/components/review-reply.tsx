import Link from "next/link";
import { ChevronRight, MessageCircle } from "lucide-react";
import { REASON_AT, type ReviewReply } from "@/lib/review";
import { getT } from "@/lib/i18n";
import { submitForReviewAction } from "@/app/actions";
import { Mark } from "@/components/mark";
import { SubmitButton } from "@/components/submit-button";

/** "Our team asked for a small change": what to fix, each line one tap from its place on the edit page. */
export async function ReviewReplyCard({ reply, editedAt, ready, className = "" }: { reply: ReviewReply; editedAt: string | Date; ready: boolean; className?: string }) {
  const t = await getT();
  // "Send again" comes only after something was changed (sending back sets both times in one go).
  const edited = new Date(editedAt).getTime() > new Date(reply.at).getTime();
  return (
    <section className={`card border-t-4 border-t-warn p-5 grid gap-4 ${className}`} aria-labelledby="reply-h" data-review-reply>
      <div className="flex items-center gap-3">
        <Mark name="papers" eager className="size-16" />
        <div className="grid gap-0.5">
          <h2 id="reply-h" className="font-sans tracking-normal font-bold text-lg leading-snug">{t(reply.reasons.length > 1 ? "rv.titleN" : "rv.title")}</h2>
          <p className="text-sm text-muted">{t("rv.body")}</p>
        </div>
      </div>
      {reply.reasons.length > 0 && (
        <ul className="grid gap-1.5">
          {reply.reasons.map((r) => (
            <li key={r}>
              <Link href={`/me/edit#${REASON_AT[r]}`} className="group flex items-center gap-2.5 rounded-xl bg-warn-soft px-3.5 py-2.5 no-underline text-ink font-semibold text-sm">
                <span className="flex-1">{t(`rv.${r}`)}</span>
                <span className="text-rose-ink inline-flex items-center gap-0.5 shrink-0">{t("rv.fix")}<ChevronRight size={16} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" /></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {reply.message && (
        <blockquote className="flex gap-2.5 rounded-2xl rounded-tl-md bg-blush px-4 py-3">
          <MessageCircle size={17} aria-hidden="true" className="text-rose shrink-0 mt-1" />
          <p className="whitespace-pre-line [overflow-wrap:anywhere]"><span className="sr-only">{t("rv.from")} </span>{reply.message}</p>
        </blockquote>
      )}
      {!reply.reasons.length && !reply.message && <p>{t("rv.plain")}</p>}
      {edited && ready ? (
        <form action={submitForReviewAction} className="flex flex-wrap items-center gap-3">
          <input type="hidden" name="then" value="me" />
          <SubmitButton pending={t("common.sending")}>{t("rv.again")}</SubmitButton>
          <p className="text-sm text-muted">{t("rv.saved")}</p>
        </form>
      ) : !reply.reasons.length && <Link href="/me/edit" className="btn btn-primary justify-self-start">{t("me.edit")}</Link>}
    </section>
  );
}
