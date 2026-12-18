"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useFormStatus } from "react-dom";
import { SubmitButton } from "@/components/submit-button";

const noop = () => () => {};

/**
 * Put inside a settings form: with JavaScript, any change (a switch, a radio) saves straight away,
 * as phone settings do, and no Save button is shown. Without JavaScript it is a normal Save button.
 */
export function AutoSave({ label, saving }: { label: string; saving: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  useEffect(() => {
    const form = ref.current?.closest("form");
    if (!form) return;
    const save = () => form.requestSubmit();
    form.addEventListener("change", save);
    return () => form.removeEventListener("change", save);
  }, []);
  return (
    <span ref={ref} className="contents">
      {hydrated
        ? <Saving text={saving} />
        : <SubmitButton className="btn btn-secondary justify-self-start" pending={saving}>{label}</SubmitButton>}
    </span>
  );
}

function Saving({ text }: { text: string }) {
  const { pending } = useFormStatus();
  // Announced to screen readers only: no empty row kept under the setting; the page shows "Saved" when done.
  return <span role="status" className="sr-only">{pending ? text : ""}</span>;
}
