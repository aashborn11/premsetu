"use client";

import { useState } from "react";
import { UsersRound } from "lucide-react";
import { toast } from "./toaster";

/** Makes the family link if there is none yet, then opens the phone's share sheet (WhatsApp), or copies it on a computer. */
export function AskFamilyButton({ path, open, s }: {
  path: string | null; open: () => Promise<string | null>;
  s: { label: string; text: string; copied: string; wa: string; busy: string; failed: string };
}) {
  const [busy, setBusy] = useState(false);
  const share = async () => {
    setBusy(true);
    try {
      const to = path ?? (await open());
      if (!to) { toast({ text: s.failed }); return; }
      const url = `${location.origin}${to}`;
      if (navigator.share) {
        try { await navigator.share({ title: "PremSetu", text: s.text, url }); return; } catch (e) {
          // Closed the sheet: nothing more to do. Any other reason (the tap was too long ago): copy it instead.
          if ((e as Error).name === "AbortError") return;
        }
      }
      try { await navigator.clipboard.writeText(`${s.text} ${url}`); } catch { /* the toast still offers WhatsApp */ }
      toast({ text: s.copied, href: `https://wa.me/?text=${encodeURIComponent(`${s.text} ${url}`)}`, link: s.wa, external: true });
    } catch {
      toast({ text: s.failed });
    } finally {
      setBusy(false);
    }
  };
  return (
    <button type="button" className="btn btn-primary btn-lg" onClick={share} disabled={busy} aria-busy={busy}>
      <UsersRound size={19} aria-hidden="true" />{busy ? s.busy : s.label}
    </button>
  );
}
