"use client";

import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";

/**
 * A submit button for answers that cannot be taken back (Decline): the first tap only asks
 * "Tap again to …" for a few seconds; the second tap sends. Without JavaScript it sends at once.
 */
export function ConfirmButton({ children, confirm, pending, className = "btn btn-secondary", name, value }: {
  children: React.ReactNode;
  confirm: string;
  pending?: string;
  className?: string;
  name?: string;
  value?: string;
}) {
  const { pending: busy } = useFormStatus();
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const id = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(id);
  }, [armed]);
  return (
    <>
      <button
        type="submit"
        name={name}
        value={value}
        disabled={busy}
        aria-disabled={busy}
        className={`${className} ${armed ? "border-bad! text-bad! bg-bad-soft!" : ""}`}
        onClick={(e) => { if (!armed) { e.preventDefault(); setArmed(true); } }}
        onBlur={() => setArmed(false)}
      >
        {busy ? (pending ?? "…") : armed ? confirm : children}
      </button>
      <span role="status" className="sr-only">{armed ? confirm : ""}</span>
    </>
  );
}
