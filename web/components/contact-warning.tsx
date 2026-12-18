"use client";

import { useState } from "react";
import { ShieldAlert } from "lucide-react";
import { hasContactDetails } from "@/lib/contact-check";

/** Live check while typing: returns an input handler and whether the text holds contact details. The server checks again. */
export function useContactCheck(initial = "") {
  const [bad, setBad] = useState(() => hasContactDetails(initial));
  const onText = (text: string) => setBad(hasContactDetails(text));
  return [bad, onText] as const;
}

export function ContactWarning({ show, id, text }: { show: boolean; id: string; text: string }) {
  return (
    <p id={id} role="status" className={show ? "flex items-start gap-2 rounded-xl bg-bad-soft text-bad text-sm font-semibold px-3 py-2" : "sr-only"}>
      {show && <><ShieldAlert size={16} className="shrink-0 mt-0.5" aria-hidden="true" />{text}</>}
    </p>
  );
}
