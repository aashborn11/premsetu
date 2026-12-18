"use client";

import { Users } from "lucide-react";
import { toast } from "./toaster";

/** Sends a numbered list of profiles (first name, age, place and link) to family in one message, so they can
    reply with the numbers they like. Phone: the share sheet. Computer: copies it and offers WhatsApp Web. */
export function ShareListButton({ intro, outro, items, label, copied, wa, className = "btn btn-secondary" }: {
  intro: string; outro: string; items: { text: string; path: string }[]; label: string; copied: string; wa: string; className?: string;
}) {
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        const body = [intro, ...items.map((x, i) => `${i + 1}. ${x.text}: ${location.origin}${x.path}`), outro].filter(Boolean).join("\n");
        if (navigator.share) {
          try { await navigator.share({ title: "PremSetu", text: body }); } catch { /* closed the sheet */ }
          return;
        }
        let ok = true;
        try { await navigator.clipboard.writeText(body); } catch { ok = false; }
        toast({ text: ok ? copied : label, href: `https://wa.me/?text=${encodeURIComponent(body)}`, link: wa, external: true });
      }}
    >
      <Users size={18} aria-hidden="true" />{label}
    </button>
  );
}
