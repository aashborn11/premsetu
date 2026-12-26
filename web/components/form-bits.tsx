"use client";

import { heightOptions } from "@/lib/heights";

/** Puts a tapped suggestion into a text field and tells the form about it, as if it had been typed. */
export function fillField(id: string, value: string) {
  const el = document.getElementById(id) as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null;
  if (!el) return;
  el.value = value;
  el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
}

/** Height in feet and inches (the form still sends centimetres). */
export function HeightSelect({ value, empty, ftIn, ...rest }: { value: string; empty: string; /** "{ft} ft {in} in" */ ftIn: string } & Record<`aria-${string}`, string | boolean | undefined>) {
  return (
    <select id="heightCm" name="heightCm" className="input" defaultValue={value} {...rest}>
      <option value="">{empty}</option>
      {heightOptions(value).map((o) => (
        <option key={o.cm} value={o.cm}>{ftIn.replace("{ft}", String(o.ft)).replace("{in}", String(o.in))} ({o.cm} cm)</option>
      ))}
    </select>
  );
}

/** One-tap answers under a text field. */
export function Quick({ to, items, label }: { to: string; items: readonly { value: string; label: string }[]; label: string }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
      {items.map((x) => (
        <button key={x.value} type="button" className="chip chip-sm" onClick={() => fillField(to, x.label)}>{x.label}</button>
      ))}
    </div>
  );
}

/** Once a town we know is typed, its state is filled in, unless the family already chose one themselves. */
export function fillState(city: string, states: Record<string, string>, own: { current: boolean }): boolean {
  const el = document.getElementById("state") as HTMLSelectElement | null;
  const s = states[city.trim().toLowerCase().normalize("NFC").replace(/[\s.-]+/g, " ")];
  if (!el || !s || (el.value && own.current)) return false;
  el.value = s;
  return true;
}
