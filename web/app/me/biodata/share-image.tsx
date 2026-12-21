"use client";

import { useState } from "react";
import { ImageDown } from "lucide-react";

/** Makes the biodata picture and hands it to the phone's share sheet (WhatsApp is one tap from there).
    Where a browser can't share files, the picture downloads instead. */
export function ShareImageButton({ href, file, label, busy, className = "btn btn-primary" }: { href: string; file: string; label: string; busy: string; className?: string }) {
  const [working, setWorking] = useState(false);
  async function go() {
    setWorking(true);
    try {
      const res = await fetch(href, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const blob = await res.blob();
      const f = new File([blob], file, { type: "image/png" });
      if (navigator.canShare?.({ files: [f] })) {
        try { await navigator.share({ files: [f] }); } catch { /* closed the sheet */ }
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = file;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
      }
    } catch {
      window.open(href, "_blank", "noopener");
    } finally {
      setWorking(false);
    }
  }
  return (
    <button type="button" className={className} onClick={go} disabled={working} aria-busy={working}>
      <ImageDown size={18} aria-hidden="true" />{working ? busy : label}
    </button>
  );
}
