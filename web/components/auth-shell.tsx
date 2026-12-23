import { BadgeCheck, IndianRupee, PhoneOff } from "lucide-react";
import { Toran } from "./festive";
import type { T } from "@/lib/i18n-dict";
import { rupees } from "@/lib/fields";
import { pricePaise } from "@/lib/plans";

/** Log in and sign up: the form on the right, the bridge picture with three promises on the left (wide screens only). */
export function AuthShell({ t, children }: { t: T; children: React.ReactNode }) {
  const points = [
    { Icon: BadgeCheck, text: t("auth.side1") },
    { Icon: PhoneOff, text: t("auth.side2") },
    { Icon: IndianRupee, text: t("auth.side3", { reg: rupees(pricePaise("registration")) }) },
  ];
  return (
    <div className="bg-glow">
      <div className="container-page pt-6 pb-10 md:pb-12 lg:pt-8 grid gap-8 lg:grid-cols-[0.95fr_1.05fr] lg:gap-12 items-start">
        <aside className="auth-scene relative hidden lg:grid h-[min(46rem,calc(100dvh-7.5rem))] min-h-[36rem] overflow-hidden rounded-[28px] border border-gold/60 content-between lg:sticky lg:top-24">
          <div className="relative">
            <Toran />
            <p className="px-8 text-center font-display text-3xl text-tagline" lang="hi">रिश्तों का प्रेम सेतु</p>
          </div>
          <ul className="relative m-4 grid gap-2.5 rounded-[20px] bg-surface/95 p-4 shadow-[var(--shadow-card)]">
            {points.map(({ Icon, text }) => (
              <li key={text} className="flex gap-3 items-center font-medium">
                <span className="grid place-items-center size-9 shrink-0 rounded-full bg-rose-soft text-rose" aria-hidden="true"><Icon size={18} /></span>
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </aside>
        <div className="w-full max-w-xl mx-auto lg:mx-0 grid gap-6 animate-rise">{children}</div>
      </div>
    </div>
  );
}
