"use client";

import { useState } from "react";
import { Check, Eye, EyeOff } from "lucide-react";
import { tr, type Strings } from "@/lib/i18n-client";
import type { PASSWORD_KEYS } from "@/lib/i18n-keys";
import { isCommonPassword } from "@/lib/common-password";

/** Password input with a show/hide button and (sign-up) a live checklist of the rules. */
export function PasswordField({ s, autoComplete, rules = false, invalid, describedBy, id = "password", name = "password" }: {
  s: Strings<(typeof PASSWORD_KEYS)[number]>;
  /** Defaults to "password"; set both for a second password box on the same form. */
  id?: string;
  name?: string;
  autoComplete: "current-password" | "new-password";
  rules?: boolean;
  invalid?: boolean;
  describedBy?: string;
}) {
  const t = tr(s);
  const [show, setShow] = useState(false);
  const [value, setValue] = useState("");
  const checks = [
    { ok: value.length >= 8, label: t("pw.len") },
    { ok: /[A-Z]/.test(value), label: t("pw.upper") },
    { ok: /[a-z]/.test(value), label: t("pw.lower") },
    { ok: /\d/.test(value), label: t("pw.digit") },
    { ok: value.length >= 8 && !isCommonPassword(value), label: t("pw.notCommon") },
  ];
  return (
    <>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={show ? "text" : "password"}
          className="input pr-12"
          autoComplete={autoComplete}
          required
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 grid place-items-center size-9 rounded-full text-muted hover:text-ink hover:bg-sunken cursor-pointer"
          aria-label={show ? t("pw.hide") : t("pw.show")}
          aria-pressed={show}
        >
          {show ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      </div>
      {rules && (
        <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm" aria-live="polite">
          {checks.map((c) => (
            <li key={c.label} className={`flex items-center gap-1.5 ${c.ok ? "text-ok font-semibold" : "text-muted"}`}>
              <span className={`grid place-items-center size-4 rounded-full ${c.ok ? "bg-ok text-white" : "border border-line-strong"}`} aria-hidden="true">
                {c.ok && <Check size={11} strokeWidth={3.5} />}
              </span>
              {c.label}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
