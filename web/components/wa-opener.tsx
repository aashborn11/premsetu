"use client";

import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { tr, type Strings } from "@/lib/i18n-client";
import type { WA_OPENER_KEYS } from "@/lib/i18n-keys";
import { whatsappLink } from "@/lib/fields";

// WhatsApp with a choice of first message: tap Hello, Families or A call and the chat opens with that
// line typed in. The person still reads it and presses send in WhatsApp; nothing is sent from here.
const KINDS = ["hello", "family", "call"] as const;
type Kind = (typeof KINDS)[number];

export function WaOpener({ phone, name, s, linkClass, size = 18, dark = false }: {
  phone: string; name: string; s: Strings<(typeof WA_OPENER_KEYS)[number]>; linkClass: string; size?: number; dark?: boolean;
}) {
  const t = tr(s);
  const [kind, setKind] = useState<Kind>("hello");
  const chip = (on: boolean) => dark
    ? `rounded-full px-3 py-1 text-sm font-semibold border ${on ? "bg-white text-[#6f1f2e] border-white" : "border-white/50 text-white hover:bg-white/10"}`
    : `rounded-full px-3 py-1 text-sm font-semibold border ${on ? "bg-action text-white border-action" : "border-line text-ink hover:bg-rose-soft"}`;
  return (
    <div className="grid gap-2">
      <a href={whatsappLink(phone, t(`wa.${kind}`, { name }))} target="_blank" rel="noopener noreferrer"
        className={linkClass} aria-label={t("wa.label", { name })}>
        <MessageCircle size={size} aria-hidden="true" />WhatsApp
      </a>
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t("wo.label")}>
        <span className={`text-sm w-full sm:w-auto ${dark ? "text-white/85" : "text-muted"}`}>{t("wo.label")}</span>
        {KINDS.map((k) => (
          <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={chip(kind === k)}>
            {t(`wo.${k}`)}
          </button>
        ))}
      </div>
    </div>
  );
}
