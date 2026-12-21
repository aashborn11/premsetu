"use client";

import { useState } from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import type { Key } from "@/lib/i18n-dict";
import { trKeys } from "@/lib/i18n-client";
import { plain } from "@/lib/astro/plain";
import { ListenButton } from "@/components/listen-button";
import { ask } from "@/app/me/kundali/baba";

/** "Ask Baba about this match": one tap streams a short reading of the Guna Milan result. Saved readings come back free. */
export function MatchBaba({ other, strings }: { other: string; strings: Partial<Record<Key, string>> }) {
  const t = trKeys<Key>(strings);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  async function go() {
    setNote(null);
    setBusy(true);
    const err = await ask({ kind: "match", other }, setText);
    setBusy(false);
    if (err) {
      setText("");
      const k: Record<string, Key> = { daily: "bb.daily", slow: "bb.slow", soon: "bb.soon", birth: "gm.addMine" };
      setNote(t(k[err] ?? "bb.error"));
    }
  }

  return (
    <div className="grid gap-3 border-t border-line pt-4" aria-live="polite">
      {!text && !busy && (
        <button type="button" className="btn btn-secondary justify-self-start btn-wrap gap-2" onClick={go}>
          <Sparkles size={18} className="text-saffron-ink" aria-hidden="true" />{t("gb.ask")}
        </button>
      )}
      {busy && !text && <p className="text-muted flex items-center gap-2" role="status"><span className="size-2 rounded-full bg-saffron animate-ping" aria-hidden="true" />{t("bb.writing")}</p>}
      {text && (
        <div className="grid gap-2">
          <h3 className="font-sans tracking-normal font-bold flex items-center gap-2"><Sparkles size={16} className="text-saffron-ink" aria-hidden="true" />{t("gb.title")}</h3>
          <div className="whitespace-pre-line text-[0.95rem] leading-relaxed">{plain(text)}</div>
          {!busy && <ListenButton text={plain(text)} labels={{ listen: t("ls.listen"), stop: t("ls.stop") }} className="btn btn-secondary btn-sm min-h-11 gap-1.5 justify-self-start" />}
          <p className="text-xs text-muted">{t("gb.note")}</p>
        </div>
      )}
      {note && (
        <p className="text-sm text-muted" role="status">
          {note}{note === t("bb.daily") && <> <Link href="/membership">{t("nav.membership")}</Link></>}
        </p>
      )}
    </div>
  );
}
