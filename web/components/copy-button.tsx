"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** Copies a short text (e.g. a UPI ID). Shows "Copied" for two seconds. */
export function CopyButton({ text, label, done }: { text: string; label: string; done: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-secondary btn-sm"
      onClick={async () => {
        try { await navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 2000); } catch { /* clipboard blocked: the text is selectable */ }
      }}
    >
      {ok ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
      <span aria-live="polite">{ok ? done : label}</span>
    </button>
  );
}
