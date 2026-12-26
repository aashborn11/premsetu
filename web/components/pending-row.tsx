"use client";

import { ChevronRight, LoaderCircle } from "lucide-react";
import { useFormStatus } from "react-dom";

/** A whole row that submits its form: the arrow turns into a turning circle while the answer is on its way. */
export function PendingRow({ className, children }: { className: string; children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={`${className} ${pending ? "border-rose! bg-rose-soft!" : ""}`} aria-disabled={pending} aria-busy={pending}>
      {children}
      {pending
        ? <LoaderCircle size={18} aria-hidden="true" className="shrink-0 animate-spin text-rose" />
        : <ChevronRight size={18} aria-hidden="true" className="text-muted shrink-0 transition group-hover:translate-x-0.5 group-hover:text-rose" />}
    </button>
  );
}
