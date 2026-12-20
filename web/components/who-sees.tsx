"use client";

import { useState } from "react";
import { Eye, EyeOff, Lock, Phone, ImageIcon, UserRound, ScrollText } from "lucide-react";

type Labels = {
  title: string;
  roles: [string, string, string];
  rows: [string, string, string, string];
  shown: string;
  hidden: string;
  photoNote: string;
};

// Which rows each viewer sees: visitor, member, mutual match.
const SEE: boolean[][] = [
  [true, false, false, false],
  [true, true, true, false],
  [true, true, true, true],
];
const ICONS = [UserRound, ImageIcon, ScrollText, Phone];

/** "Who sees what" as a toggle: pick a viewer and watch the profile open up. */
export function WhoSees({ l }: { l: Labels }) {
  const [r, setR] = useState(0);
  return (
    <div className="grid gap-5">
      <div role="radiogroup" aria-label={l.title} className="grid grid-cols-3 rounded-full border border-white/20 bg-white/[0.06] p-1">
        {l.roles.map((name, n) => (
          <button
            key={name}
            type="button"
            role="radio"
            aria-checked={n === r}
            onClick={() => setR(n)}
            className={`rounded-full min-h-11 px-2 text-sm sm:text-base font-bold transition ${n === r ? "bg-white text-[#6f1f2e] shadow" : "text-white/80 hover:text-white"}`}
          >
            {name}
          </button>
        ))}
      </div>
      <ul className="grid gap-2.5" aria-live="polite">
        {l.rows.map((row, n) => {
          const on = SEE[r]![n]!;
          const Icon = ICONS[n]!;
          return (
            <li
              key={row}
              className={`flex items-center gap-3 rounded-2xl border px-4 py-3 transition-all duration-300 ${on ? "border-white/25 bg-white/[0.1]" : "border-white/10 bg-transparent"}`}
            >
              <span className={`grid place-items-center size-9 rounded-full transition ${on ? "bg-white text-[#6f1f2e]" : "bg-white/10 text-white/50"}`} aria-hidden="true">
                {on ? <Icon size={17} /> : <Lock size={16} />}
              </span>
              <span className={`flex-1 font-semibold ${on ? "text-white" : "text-white/55 line-through decoration-white/30"}`}>{row}</span>
              <span className={`inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide ${on ? "text-[#f0c27a]" : "text-white/65"}`}>
                {on ? <Eye size={14} aria-hidden="true" /> : <EyeOff size={14} aria-hidden="true" />}
                {on ? l.shown : l.hidden}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="text-sm text-white/70">{l.photoNote}</p>
    </div>
  );
}
