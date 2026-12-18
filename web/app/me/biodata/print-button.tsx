"use client";

import { Printer } from "lucide-react";

/** Opens the browser's print sheet, where "Save as PDF" is one of the choices. */
export function PrintButton({ label }: { label: string }) {
  return (
    <button type="button" className="btn btn-secondary" onClick={() => window.print()}>
      <Printer size={18} aria-hidden="true" />{label}
    </button>
  );
}
