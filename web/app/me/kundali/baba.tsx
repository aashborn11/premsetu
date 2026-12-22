"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Sparkles, Send, ScrollText } from "lucide-react";
import type { Key } from "@/lib/i18n-dict";
import { trKeys } from "@/lib/i18n-client";
import { plain } from "@/lib/astro/plain";
import { ListenButton } from "@/components/listen-button";
import type { Asker } from "@/lib/astro/baba";


type Turn = { q: string; a: string; done: boolean; error?: boolean };
const QUESTIONS: Key[] = ["bb.q1", "bb.q2", "bb.q3", "bb.q4", "bb.q5", "bb.q6"];
const FAMILY_QUESTIONS: Key[] = ["bb.f1", "bb.f2", "bb.f3", "bb.f4", "bb.f5", "bb.f6"];

/** The same questions, asked by family about the bride or groom ("my daughter's", "मेरी बेटी की"). */
export function familyQuestions(t: (k: Key, v?: Record<string, string | number>) => string, a: NonNullable<Asker>): string[] {
  const f = a.gender === "female";
  const who = a.rel === "parent" ? (f ? "daughter" : "son") : a.rel === "sibling" ? (f ? "sister" : "brother") : f ? "her" : "him";
  const p = t(`bb.who.${who}` as Key);
  return FAMILY_QUESTIONS.map((k) => t(k, { p }));
}

/** Reads a streamed plain-text answer, piece by piece. Returns an error code instead when the server refused. */
export async function ask(payload: object, onText: (s: string) => void): Promise<string | null> {
  const res = await fetch("/api/astro", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
  if (!res.ok) {
    const j = (await res.json().catch(() => ({}))) as { error?: string };
    return j.error ?? "error";
  }
  const reader = res.body!.getReader();
  const dec = new TextDecoder();
  let text = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    text += dec.decode(value, { stream: true });
    if (text.startsWith("\u0000error")) return "error";
    onText(text);
  }
  return null;
}

export function BabaPanel({ strings, ready, left: startLeft, reading: savedReading, asker = null, name = "" }: { strings: Partial<Record<Key, string>>; ready: boolean; left: number; reading: string | null; asker?: Asker; name?: string }) {
  const t = trKeys<Key>(strings);
  const [reading, setReading] = useState(savedReading ?? "");
  const [readingBusy, setReadingBusy] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [left, setLeft] = useState(startLeft);
  const [note, setNote] = useState<string | null>(null);
  const [text, setText] = useState("");
  const busy = readingBusy || turns.some((x) => !x.done);
  const bottom = useRef<HTMLDivElement>(null);

  const message = (code: string) => {
    const k: Record<string, Key> = { topic: "bb.offTopic", long: "bb.long", daily: "bb.daily", slow: "bb.slow", soon: "bb.soon", empty: "bb.offTopic" };
    return t(k[code] ?? "bb.error");
  };

  async function getReading() {
    setNote(null);
    setReadingBusy(true);
    const err = await ask({ kind: "reading" }, setReading);
    setReadingBusy(false);
    if (err) { setNote(message(err)); setReading(""); } else setLeft((n) => Math.max(0, n - (savedReading ? 0 : 1)));
  }

  async function question(q: string) {
    if (busy || !q.trim()) return;
    setNote(null);
    setText("");
    const i = turns.length;
    setTurns((xs) => [...xs, { q, a: "", done: false }]);
    setTimeout(() => bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" }), 50);
    const err = await ask({ kind: "ask", question: q }, (a) => setTurns((xs) => xs.map((x, j) => (j === i ? { ...x, a } : x))));
    setTurns((xs) => xs.map((x, j) => (j === i ? { ...x, done: true, error: !!err, a: err ? message(err) : x.a } : x)));
    if (!err) setLeft((n) => Math.max(0, n - 1));
  }

  if (!ready) {
    return (
      <section className="night-panel rounded-[22px] overflow-hidden text-white grid gap-3 text-center justify-items-center px-5 pt-6 sm:grid-cols-[1fr_15rem] sm:gap-6 sm:text-left sm:justify-items-start sm:px-7 sm:pt-5">
        <div className="grid gap-3 justify-items-center sm:justify-items-start sm:self-center sm:pb-5">
          <p className="font-display text-2xl font-semibold leading-snug">{t("bb.soon")}</p>
          <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
            <Link href="/browse" className="btn btn-on-dark btn-sm min-h-11">{t("bb.soonBrowse")}</Link>
            <Link href="/guna-milan" className="btn btn-on-dark btn-sm min-h-11">{t("bb.soonCalc")}</Link>
          </div>
        </div>
        <Image src="/art/scenes/astrologer.webp" alt="" width={720} height={720} sizes="15rem" className="h-auto w-56 sm:w-full sm:self-end" />
      </section>
    );
  }

  const listen = { listen: t("ls.listen"), stop: t("ls.stop") };
  return (
    <section aria-labelledby="baba-h" className="grid gap-4">
      {/* The reading: one tap, then kept. */}
      <div className="card p-5 grid gap-3 bg-gradient-to-br from-surface to-marigold-soft/50">
        <h2 id="reading-h" className="text-xl font-semibold flex items-center gap-2"><ScrollText size={20} className="text-saffron-ink" aria-hidden="true" />{asker && name ? t("bb.readingFor", { name }) : t("bb.reading")}</h2>
        {reading ? (
          <>
            <div className="whitespace-pre-line leading-relaxed [&::first-line]:font-semibold" aria-live="polite">{plain(reading)}</div>
            {!readingBusy && <ListenButton text={plain(reading)} labels={listen} className="btn btn-secondary btn-sm min-h-11 gap-1.5 justify-self-start" />}
          </>
        ) : readingBusy ? (
          <p className="text-muted flex items-center gap-2" role="status"><span className="size-2 rounded-full bg-saffron animate-ping" aria-hidden="true" />{t("bb.writing")}</p>
        ) : (
          <button type="button" className="btn btn-primary btn-lg justify-self-start" onClick={getReading} disabled={left <= 0}>
            <Sparkles size={18} aria-hidden="true" />{(asker && name ? t("bb.getReadingFor", { name }) : t("bb.getReading"))}
          </button>
        )}
      </div>

      {/* Questions: tap one, or type a short one. */}
      <div className="card p-5 grid gap-4">
        <div className="flex items-end justify-between gap-3 flex-wrap">
          <div>
            <h2 id="baba-h" className="text-xl font-semibold">{t("bb.title")}</h2>
            <p className="text-sm text-muted">{t("bb.sub")}</p>
          </div>
          <span className="badge bg-marigold-soft text-saffron-ink">{t("bb.left", { n: left })}</span>
        </div>

        {turns.length > 0 && (
          <ol className="grid gap-3" aria-live="polite">
            {turns.map((x, i) => (
              <li key={i} className="grid gap-2">
                <p className="justify-self-end max-w-[85%] rounded-2xl rounded-br-md bg-rose-soft text-rose-ink px-4 py-2.5"><span className="sr-only">{t("bb.you")}: </span>{x.q}</p>
                <div className={`max-w-[92%] rounded-2xl rounded-bl-md px-4 py-3 whitespace-pre-line leading-relaxed ${x.error ? "bg-sunken text-muted" : "bg-marigold-soft/60"}`}>
                  <span className="sr-only">{t("bb.baba")}: </span>
                  {x.a ? plain(x.a) : <span className="text-muted" role="status">{t("bb.writing")}</span>}
                </div>
                {x.done && !x.error && x.a && <ListenButton text={plain(x.a)} labels={listen} className="btn btn-secondary btn-sm min-h-11 gap-1.5 justify-self-start" />}
              </li>
            ))}
          </ol>
        )}

        <div className="grid gap-2">
          <p className="text-sm font-semibold text-muted">{t("bb.tap")}</p>
          <div className="flex flex-wrap gap-2">
            {(asker ? familyQuestions(t, asker) : QUESTIONS.map((k) => t(k))).map((q) => (
              <button key={q} type="button" className="chip text-left" disabled={busy || left <= 0} onClick={() => question(q)}>{q}</button>
            ))}
          </div>
        </div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); question(text); }}>
          <label htmlFor="baba-q" className="sr-only">{t("bb.placeholder")}</label>
          <input id="baba-q" className="input flex-1 min-w-0" maxLength={300} value={text} onChange={(e) => setText(e.target.value)}
            placeholder={t("bb.placeholder")} disabled={busy || left <= 0} autoComplete="off" />
          <button type="submit" className="btn btn-primary px-4" disabled={busy || left <= 0 || !text.trim()} aria-label={t("bb.send")}>
            <Send size={18} aria-hidden="true" />
          </button>
        </form>
        {note && <p className="notice notice-warn" role="status">{note}</p>}
        {left <= 0 && <p className="text-sm text-muted">{t("bb.daily")} <Link href="/membership">{t("nav.membership")}</Link></p>}
        <div ref={bottom} />
      </div>
    </section>
  );
}
