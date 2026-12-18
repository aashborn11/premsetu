"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton({
  children,
  pending: pendingText,
  className = "btn btn-primary",
  name,
  value,
  label,
}: {
  children: React.ReactNode;
  pending?: string;
  className?: string;
  name?: string;
  value?: string;
  /** Accessible name when the visible text is shorter (e.g. it leaves out who). */
  label?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} aria-disabled={pending} name={name} value={value} aria-label={pending ? undefined : label}>
      {pending ? (pendingText ?? (document.documentElement.lang.startsWith("hi") ? "रुकिए…" : "Please wait…")) : children}
    </button>
  );
}
