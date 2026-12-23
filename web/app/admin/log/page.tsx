import type { Metadata } from "next";
import Link from "next/link";
import { LogList, Pages, TeamHead } from "@/components/team";
import { requireAdmin } from "@/lib/session";
import { adminLog, LOG_PAGE } from "@/lib/team";

export const metadata: Metadata = { title: "Log · Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function LogPage({ searchParams }: { searchParams: Promise<{ page?: string; by?: string }> }) {
  const [v, sp] = await Promise.all([requireAdmin(), searchParams]);
  const page = Math.min(Math.max(Number.parseInt(sp.page ?? "", 10) || 1, 1), 1000);
  const teamOnly = sp.by === "team";
  const rows = await adminLog(v.id, { page, teamOnly });
  const link = (team: boolean, p = 1) => `/admin/log${team || p > 1 ? `?${new URLSearchParams({ ...(team ? { by: "team" } : {}), ...(p > 1 ? { page: String(p) } : {}) })}` : ""}`;
  return (
    <div className="container-page max-w-4xl py-8 grid gap-6">
      <TeamHead at="log" title="Log"><p className="text-muted">Everything the team does here is written down and cannot be changed or removed.</p></TeamHead>
      <nav aria-label="Show" className="flex gap-2">
        {([[false, "Everything"], [true, "Only the team"]] as const).map(([team, label]) => (
          <Link key={label} href={link(team)} aria-current={team === teamOnly ? "true" : undefined}
            className={`chip chip-sm no-underline text-ink ${team === teamOnly ? "!bg-rose-soft !border-rose !text-rose-ink" : ""}`}>{label}</Link>
        ))}
      </nav>
      <LogList rows={rows} />
      <Pages page={page} size={LOG_PAGE} total={rows[0]?.total ?? 0} href={(p) => link(teamOnly, p)} />
    </div>
  );
}
