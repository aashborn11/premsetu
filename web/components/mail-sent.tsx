"use client";

import { tr, type Strings } from "@/lib/i18n-client";
import type { MAIL_SENT_KEYS } from "@/lib/i18n-keys";
import { Mark } from "@/components/mark";

/** "Check your email": shown in place of a form that has just sent a link. */
export function MailSent({ message, strings, href }: { message?: string; strings: Strings<(typeof MAIL_SENT_KEYS)[number]>; /** The page of the form, to start again. */ href: string }) {
  const t = tr(strings);
  return (
    <div className="grid gap-3 justify-items-center text-center" role="status">
      <Mark name="letter" eager className="size-28" />
      <h2 className="text-2xl font-semibold">{t("ms.title")}</h2>
      <p>{message}</p>
      <p className="text-sm text-muted">{t("fp.spam")}</p>
      {/* A plain link on purpose: it loads the page afresh, with an empty form. */}
      <a href={href} className="text-sm font-semibold min-h-9 inline-flex items-center">{t("ms.wrong")}</a>
    </div>
  );
}
