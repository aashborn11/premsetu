"use client";

import { Share2 } from "lucide-react";
import { toast } from "./toaster";

/** "Share with family": the phone's share sheet (WhatsApp, Messages…) where there is one, else copies the link.
    Shares only the link: someone who is not a member sees just the public card. */
export function ShareButton({ path, label, text, copied, wa, className = "btn btn-secondary" }: {
  path: string; label: string; text: string; copied: string; wa: string; className?: string;
}) {
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        const url = `${location.origin}${path}`;
        if (navigator.share) {
          try { await navigator.share({ title: "PremSetu", text, url }); } catch { /* closed the sheet */ }
          return;
        }
        // Desktop: copy the link, and offer WhatsApp (Web) in the toast, where most families talk.
        const whatsapp = `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`;
        let ok = true;
        try { await navigator.clipboard.writeText(`${text} ${url}`); } catch { ok = false; }
        toast({ text: ok ? copied : label, href: whatsapp, link: wa, external: true });
      }}
    >
      <Share2 size={18} aria-hidden="true" />{label}
    </button>
  );
}
