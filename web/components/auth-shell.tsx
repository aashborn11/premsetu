import { BadgeCheck, IndianRupee, PhoneOff } from "lucide-react";
import { PremSetuMark } from "./logo";
import type { T } from "@/lib/i18n-dict";

/** Log in and sign up: the form on the right, a brand panel on the left (desktop only). */
export function AuthShell({ t, children }: { t: T; children: React.ReactNode }) {
  const points = [
    { Icon: BadgeCheck, text: t("auth.side1") },
    { Icon: PhoneOff, text: t("auth.side2") },
    { Icon: IndianRupee, text: t("auth.side3") },
  ];
  return (
    <div className="bg-glow">
      <div className="container-page py-8 md:py-12 grid gap-8 lg:grid-cols-[0.95fr_1.05fr] items-start">
        <aside className="relative hidden lg:grid overflow-hidden rounded-[28px] bg-plum text-white p-10 gap-8 content-between min-h-[34rem] lg:sticky lg:top-24">
          <div className="relative grid gap-5">
            <PremSetuMark size={76} disc />
            <p className="font-display text-4xl leading-tight" lang="hi">रिश्तों का<br />प्रेम सेतु</p>
            <p className="text-white/75">{t("home.tagline")}</p>
          </div>
          <ul className="relative grid gap-4">
            {points.map(({ Icon, text }) => (
              <li key={text} className="flex gap-3 items-start">
                <span className="grid place-items-center size-9 shrink-0 rounded-xl bg-white/10" aria-hidden="true"><Icon size={18} /></span>
                <span className="pt-1.5 text-white/90">{text}</span>
              </li>
            ))}
          </ul>
        </aside>
        <div className="w-full max-w-xl mx-auto lg:mx-0 grid gap-6 animate-rise">{children}</div>
      </div>
    </div>
  );
}
