"use client";

import { useState } from "react";
import { Check, RotateCcw, ShieldAlert, ShieldCheck, X } from "lucide-react";

export type QuizItem = { text: string; flag: boolean; why: string };
export type QuizCopy = {
  title: string;
  ok: string;
  flag: string;
  right: string;
  wrong: string;
  next: string;
  again: string;
  score: string; // "{n} of {total} right"
  of: string; // "{n} of {total}"
};

/** One situation at a time: tap Okay or Red flag, see why, move on. */
export function RedFlagQuiz({ items, copy }: { items: QuizItem[]; copy: QuizCopy }) {
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const done = i >= items.length;
  const item = items[Math.min(i, items.length - 1)]!;
  const fill = (s: string, n: number) => s.replace("{n}", String(n)).replace("{total}", String(items.length));

  function answer(isFlag: boolean) {
    if (pick !== null) return;
    setPick(isFlag);
    if (isFlag === item.flag) setScore((s) => s + 1);
  }
  function next() {
    setPick(null);
    setI((n) => n + 1);
  }
  function restart() {
    setI(0);
    setPick(null);
    setScore(0);
  }

  return (
    <section className="card p-5 sm:p-6 grid gap-4" aria-labelledby="quiz-h">
      <div className="flex items-center justify-between gap-3">
        <h2 id="quiz-h" className="font-semibold text-xl">{copy.title}</h2>
        {!done && <span className="text-sm text-muted tabular-nums">{fill(copy.of, i + 1)}</span>}
      </div>

      {done ? (
        <div className="grid gap-3 justify-items-start" role="status">
          <p className="text-lg font-semibold">{fill(copy.score, score)}</p>
          <button type="button" onClick={restart} className="btn btn-secondary btn-sm">
            <RotateCcw size={15} aria-hidden="true" />{copy.again}
          </button>
        </div>
      ) : (
        <>
          <p className="text-lg font-display leading-snug">“{item.text}”</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => answer(false)} aria-pressed={pick === false} disabled={pick !== null && pick !== false}
              className={`btn ${pick === false ? "btn-primary" : "btn-secondary"} disabled:opacity-50`}>
              <ShieldCheck size={17} aria-hidden="true" />{copy.ok}
            </button>
            <button type="button" onClick={() => answer(true)} aria-pressed={pick === true} disabled={pick !== null && pick !== true}
              className={`btn ${pick === true ? "btn-danger" : "btn-secondary"} disabled:opacity-50`}>
              <ShieldAlert size={17} aria-hidden="true" />{copy.flag}
            </button>
          </div>
          <div aria-live="polite">
            {pick !== null && (
              <div className="grid gap-3 justify-items-start">
                <p className={`flex items-start gap-2 font-semibold ${pick === item.flag ? "text-ok" : "text-rose-ink"}`}>
                  {pick === item.flag ? <Check size={18} aria-hidden="true" className="shrink-0 mt-0.5" /> : <X size={18} aria-hidden="true" className="shrink-0 mt-0.5" />}
                  <span>{pick === item.flag ? copy.right : copy.wrong} <span className="font-normal text-muted">{item.why}</span></span>
                </p>
                <button type="button" onClick={next} className="btn btn-primary btn-sm">{copy.next}</button>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
