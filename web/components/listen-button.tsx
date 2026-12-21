"use client";

import { useEffect, useRef, useState } from "react";
import { Square, Volume2 } from "lucide-react";

// Reads a piece of text aloud with the phone's own voice (Web Speech API), for people who find
// long text hard to read. Nothing leaves the device. Hidden where the browser has no voices.
// Hindi text (Devanagari) is read with a Hindi voice, everything else with an Indian English one.

const DEVANAGARI = /[\u0900-\u097F]/;
const langOf = (text: string) => (DEVANAGARI.test(text) ? "hi-IN" : "en-IN");

/** Splits text into short sentences: some phones stop reading a long utterance after about 15 seconds. */
function pieces(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?।])\s+/)
    .flatMap((s) => (s.length > 220 ? s.match(/.{1,200}(\s|$)/g) ?? [s] : [s]))
    .map((s) => s.trim())
    .filter(Boolean);
}

function pickVoice(lang: string): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  const base = lang.slice(0, 2);
  return voices.find((v) => v.lang.replace("_", "-") === lang) ?? voices.find((v) => v.lang.toLowerCase().startsWith(base));
}

export function ListenButton({ text, labels, className }: { text: string; labels: { listen: string; stop: string }; className?: string }) {
  const [able, setAble] = useState(false);
  const [on, setOn] = useState(false);
  const run = useRef(0);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") return;
    // Shown only in the browser, and only once the phone has a voice for this language (Hindi text with
    // no Hindi voice would be read as nonsense), so the page renders the same on the server.
    const synth = window.speechSynthesis;
    const check = () => { if (pickVoice(langOf(text))) setAble(true); };
    queueMicrotask(check);
    synth.addEventListener?.("voiceschanged", check);
    const r = run;
    return () => { r.current++; synth.removeEventListener?.("voiceschanged", check); synth.cancel(); };
  }, [text]);

  if (!able || !text.trim()) return null;

  const stop = () => { run.current++; window.speechSynthesis.cancel(); setOn(false); };
  const start = () => {
    window.speechSynthesis.cancel();
    const id = ++run.current;
    const lang = langOf(text);
    const voice = pickVoice(lang);
    const parts = pieces(text);
    parts.forEach((p, i) => {
      const u = new SpeechSynthesisUtterance(p);
      u.lang = lang;
      if (voice) u.voice = voice;
      u.rate = 0.92;
      if (i === parts.length - 1) u.onend = () => { if (run.current === id) setOn(false); };
      u.onerror = () => { if (run.current === id) setOn(false); };
      window.speechSynthesis.speak(u);
    });
    setOn(true);
  };

  return (
    <button type="button" onClick={on ? stop : start} aria-pressed={on}
            className={className ?? "btn btn-secondary btn-sm min-h-11 gap-1.5"}>
      {on ? <Square size={15} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
      {on ? labels.stop : labels.listen}
    </button>
  );
}
