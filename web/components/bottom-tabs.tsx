"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Home, Search, ShieldCheck, UserRound } from "lucide-react";

const ICONS = { home: Home, search: Search, heart: Heart, user: UserRound, shield: ShieldCheck } as const;
type Tab = { href: string; label: string; icon: keyof typeof ICONS; also?: string[] };

export function BottomTabs({ tabs, label, waiting, waitingText, photo }: { tabs: Tab[]; label: string; waiting: number; waitingText: string; photo?: string | null }) {
  const path = usePathname();
  // The longest matching href wins, so /me/saved lights "Saved", not "For you".
  // `also` lets a tab own other pages too (Profile owns Account and Preferences).
  const hits = (h: string) => path === h || path.startsWith(h + "/");
  const active = tabs
    .flatMap((t) => [t.href, ...(t.also ?? [])].filter(hits).map((h) => ({ tab: t.href, len: h.length })))
    .sort((a, b) => b.len - a.len)[0]?.tab;
  return (
    <>
      <div className="h-20 bg-plum lg:hidden" data-tabspace aria-hidden="true" />
      <nav
        aria-label={label}
        data-tabbar
        style={{ viewTransitionName: "tab-bar" }}
        className="lg:hidden fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur pb-[env(safe-area-inset-bottom)]"
      >
        <ul className={`grid mx-auto max-w-xl ${tabs.length === 4 ? "grid-cols-4" : "grid-cols-2"}`}>
          {tabs.map((tab) => {
            const Icon = ICONS[tab.icon];
            const on = tab.href === active;
            return (
              <li key={tab.href}>
                <Link
                  href={tab.href}
                  aria-current={on ? "page" : undefined}
                  className={`relative flex flex-col items-center gap-0.5 pt-2.5 pb-2 text-xs font-semibold no-underline ${on ? "text-rose" : "text-muted hover:text-ink"}`}
                >
                  <span className={`grid place-items-center h-8 w-14 rounded-full transition-colors ${on ? "bg-rose-soft" : ""}`}>
                    {tab.icon === "user" && photo ? (
                      // Your own photo stands for the Profile tab, as in most phone apps.
                      // The usual icon sits underneath, so the tab never shows an empty ring while the photo loads.
                      <span className={`relative grid place-items-center size-6 rounded-full bg-sunken ${on ? "ring-2 ring-rose ring-offset-1 ring-offset-rose-soft" : ""}`}>
                        <Icon size={15} strokeWidth={2.2} aria-hidden="true" />
                        {/* eslint-disable-next-line @next/next/no-img-element -- private, access-checked image; not for the optimiser */}
                        <img src={photo} alt="" aria-hidden="true" width={24} height={24} className="absolute inset-0 size-6 rounded-full object-cover" />
                      </span>
                    ) : (
                      <Icon size={21} strokeWidth={on ? 2.4 : 1.9} aria-hidden="true" fill={on && tab.icon === "heart" ? "currentColor" : "none"} />
                    )}
                  </span>
                  {tab.label}
                  {tab.icon === "home" && waiting > 0 && (
                    <span className="absolute top-1.5 left-1/2 ml-2 grid min-w-5 h-5 place-items-center rounded-full bg-rose px-1 text-[11px] font-bold text-white ring-2 ring-surface">
                      {waiting}<span className="sr-only"> {waitingText}</span>
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
