import Link from "next/link";
import { Check, Search } from "lucide-react";
import { adminCheckAction } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { CHECK_NAME, CHECKS, logText, NEEDED_CHECKS, teamDay, teamWhen, type CheckKind } from "@/lib/team-words";
import type { LogRow } from "@/lib/team";

const TABS = [["today", "/admin", "Today"], ["people", "/admin/people", "People"], ["money", "/admin/money", "Money"], ["log", "/admin/log", "Log"]] as const;

/** The top of every team page: where you are, the four parts of the panel, and the search that answers a phone call. */
export function TeamHead({ at, title, children, q = "", waiting = 0 }: { at: "today" | "people" | "money" | "log"; title: string; children?: React.ReactNode; q?: string; waiting?: number }) {
  return (
    <header className="grid gap-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 justify-between">
        <nav aria-label="Admin" className="chip-row -mx-1 px-1 max-sm:!gap-1.5">
          {TABS.map(([k, href, label]) => (
            <Link key={k} href={href} aria-current={at === k ? "page" : undefined}
              className={`chip no-underline font-bold max-sm:!px-3.5 ${at === k ? "!bg-ink !text-page !border-ink" : "text-ink"}`}>
              {label}{k === "today" && waiting > 0 && <span className="rounded-full bg-rose px-1.5 text-xs leading-5 text-white">{waiting}<span className="sr-only"> waiting</span></span>}
            </Link>
          ))}
        </nav>
        <form role="search" action="/admin/people" className="flex gap-2 grow sm:grow-0 sm:w-96">
          <label htmlFor="team-q" className="sr-only">Name, city, phone or PremSetu ID</label>
          <input id="team-q" name="q" type="search" className="input grow" defaultValue={q} maxLength={60} placeholder="Name, city, phone or PS10234" />
          <button className="btn btn-secondary !px-4" type="submit" aria-label="Search people"><Search size={18} aria-hidden="true" /></button>
        </form>
      </div>
      <div className="grid gap-1">
        <h1 className="text-3xl font-semibold">{title}</h1>
        {children}
      </div>
    </header>
  );
}

/** The checks the team does by hand, each a button: press when done, press again to take it back. Names what is still missing. */
export function CheckTicks({ id, done }: { id: string; done: Partial<Record<CheckKind, string>> | Set<string> }) {
  const at = (k: CheckKind) => (done instanceof Set ? (done.has(k) ? "" : undefined) : done[k]);
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Checks done by hand">
      {CHECKS.map((k) => {
        const when = at(k);
        const on = when !== undefined;
        return (
          <li key={k}>
            <form action={adminCheckAction}>
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="kind" value={k} />
              <SubmitButton name="done" value={on ? "0" : "1"} pressed={on} pending="…"
                className={`chip chip-sm cursor-pointer ${on ? "!bg-ok-soft !border-ok !text-ok" : NEEDED_CHECKS.includes(k) ? "" : "border-dashed!"}`}>
                <span className={`inline-grid size-4 place-items-center rounded-[5px] border ${on ? "border-ok bg-ok text-white" : "border-line-strong"}`} aria-hidden="true">{on && <Check size={12} strokeWidth={3.5} />}</span>
                {CHECK_NAME[k]}{when ? <span className="font-normal"> {teamDay(when)}</span> : null}{!on && !NEEDED_CHECKS.includes(k) && <span className="font-normal text-muted"> if asked</span>}
              </SubmitButton>
            </form>
          </li>
        );
      })}
    </ul>
  );
}

/** The log in words: what happened, to whom, who did it. */
export function LogList({ rows, person = false }: { rows: LogRow[]; person?: boolean }) {
  if (rows.length === 0) return <p className="text-muted">Nothing yet.</p>;
  return (
    <ul className="card divide-y divide-line text-sm">
      {rows.map((a, i) => {
        const { title, more } = logText(a.action, a.detail);
        return (
          <li key={i} className="p-3 grid gap-x-4 gap-y-0.5 sm:grid-cols-[1fr_auto]">
            <p>
              <span className="font-semibold">{title}</span>
              {!person && a.target_id && <> · {a.target ? <Link href={`/admin/people/${a.target_id}`}>{a.target}</Link> : <span className="text-muted">deleted account</span>}</>}
              {more && <span className="text-muted"> · {more}</span>}
            </p>
            <p className="text-muted sm:text-right">{a.who} · {teamWhen(a.at)}</p>
          </li>
        );
      })}
    </ul>
  );
}

/** Earlier / later, keeping the other choices in the address. */
export function Pages({ page, size, total, href }: { page: number; size: number; total: number; href: (n: number) => string }) {
  const last = Math.max(1, Math.ceil(total / size));
  if (last === 1) return null;
  return (
    <nav aria-label="Pages" className="flex items-center justify-center gap-4">
      {page > 1 && <Link href={href(page - 1)} className="btn btn-secondary btn-sm">Back</Link>}
      <span className="text-sm text-muted">Page {page} of {last}</span>
      {page < last && <Link href={href(page + 1)} className="btn btn-secondary btn-sm">Next</Link>}
    </nav>
  );
}
