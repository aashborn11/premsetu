import { demoLoginAction } from "@/app/actions";
import { DEMO_ACCOUNTS } from "@/lib/auth";
import type { Key } from "@/lib/i18n-dict";

const LABEL: Record<(typeof DEMO_ACCOUNTS)[number], Key> = {
  "rohan@premsetu.test": "demo.rohan",
  "aditi@premsetu.test": "demo.aditi",
  "arjun@premsetu.test": "demo.arjun",
  "admin@premsetu.test": "demo.admin",
};

/** Demo site only: one tap signs in as a sample account. */
export function DemoAccounts({ t }: { t: (k: Key) => string }) {
  return (
    <section id="demo" aria-labelledby="demo-h" className="card p-5 md:p-7 grid gap-4">
      <div>
        <h2 id="demo-h" className="text-lg font-semibold">{t("demo.try")}</h2>
        <p className="text-muted text-sm mt-1">{t("demo.hint")}</p>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {DEMO_ACCOUNTS.map((email) => (
          <li key={email}>
            <form action={demoLoginAction} data-demo="">
              <input type="hidden" name="email" value={email} />
              <button type="submit" className="btn btn-secondary w-full justify-start text-left whitespace-normal">{t(LABEL[email])}</button>
            </form>
          </li>
        ))}
      </ul>
    </section>
  );
}
