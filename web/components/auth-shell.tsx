import { BadgeCheck, IndianRupee, PhoneOff } from "lucide-react";
import { Toran } from "./festive";
import { HeroArt } from "./hero-art";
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
      <Toran id="auth-toran-m" className="lg:hidden opacity-80" />
      <div className="container-page py-8 md:py-12 grid gap-8 lg:grid-cols-[0.95fr_1.05fr] items-start">
        <aside className="relative hidden lg:grid overflow-hidden rounded-[28px] bg-sand text-sand-ink border border-gold/60 pb-10 gap-7 content-start lg:sticky lg:top-24">
          <Toran id="auth-toran" />
          <div className="relative grid gap-2 px-10 text-center justify-items-center">
            <p className="font-display text-3xl text-tagline" lang="hi">रिश्तों का प्रेम सेतु</p>
            <p className="text-sand-muted">{t("home.tagline")}</p>
          </div>
          <HeroArt className="max-w-[20rem] lg:max-w-[20rem]" />
          <ul className="relative grid gap-3 px-10">
            {points.map(({ Icon, text }) => (
              <li key={text} className="flex gap-3 items-start">
                <span className="grid place-items-center size-9 shrink-0 rounded-full bg-surface text-rose border border-gold/60" aria-hidden="true"><Icon size={18} /></span>
                <span className="pt-1.5">{text}</span>
              </li>
            ))}
          </ul>
        </aside>
        <div className="w-full max-w-xl mx-auto lg:mx-0 grid gap-6 animate-rise">{children}</div>
      </div>
    </div>
  );
}
