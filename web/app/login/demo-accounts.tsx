import { demoLoginAction } from "@/app/actions";
import { DEMO_ACCOUNTS } from "@/lib/auth";
import type { Key } from "@/lib/i18n-dict";
import { Avatar } from "@/components/avatar";
import Image from "next/image";
import { ChevronRight } from "lucide-react";

const LABEL: Record<(typeof DEMO_ACCOUNTS)[number], Key> = {
  "rohan@premsetu.test": "demo.rohan",
  "aditi@premsetu.test": "demo.aditi",
  "arjun@premsetu.test": "demo.arjun",
  "admin@premsetu.test": "demo.admin",
};

// The sample people's illustrated portraits (public/art); the team account has none.
const ART: Partial<Record<(typeof DEMO_ACCOUNTS)[number], string>> = {
  "rohan@premsetu.test": "/art/rohan.webp",
  "aditi@premsetu.test": "/art/aditi.webp",
  "arjun@premsetu.test": "/art/arjun.webp",
};

/** Demo site only: one tap signs in as a sample account. */
export function DemoAccounts({ t, bare = false }: { t: (k: Key) => string; /** No heading of its own (the page already has one). */ bare?: boolean }) {
  return (
    <section id="demo" aria-labelledby={bare ? undefined : "demo-h"} className="card p-5 md:p-7 grid gap-4">
      <div className={bare ? "sr-only" : undefined}>
        <h2 id="demo-h" className="text-lg font-semibold">{t("demo.try")}</h2>
        <p className="text-muted text-sm mt-1">{t("demo.hint")}</p>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {DEMO_ACCOUNTS.map((email) => {
          const [who, role] = t(LABEL[email]).split(" · ");
          return (
            <li key={email}>
              <form action={demoLoginAction} data-demo="">
                <input type="hidden" name="email" value={email} />
                <button type="submit" className="group w-full flex items-center gap-3 rounded-2xl border border-line bg-surface p-3 text-left cursor-pointer transition hover:border-rose/40 hover:bg-rose-soft/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose">
                  {ART[email] ? (
                    <Image src={ART[email]!} alt="" width={42} height={42} className="size-[42px] shrink-0 rounded-full object-cover object-top bg-sunken" />
                  ) : (
                    <Avatar id={email} name={who ?? email} showPhoto={false} size={42} />
                  )}
                  <span className="grid min-w-0 flex-1">
                    <span className="font-bold text-ink">{who}</span>
                    {role && <span className="text-sm text-muted">{role}</span>}
                  </span>
                  <ChevronRight size={18} aria-hidden="true" className="text-muted shrink-0 transition group-hover:translate-x-0.5 group-hover:text-rose" />
                </button>
              </form>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
