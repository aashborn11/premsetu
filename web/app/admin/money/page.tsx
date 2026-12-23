import type { Metadata } from "next";
import Link from "next/link";
import { TeamHead } from "@/components/team";
import { rupees } from "@/lib/fields";
import { requireAdmin } from "@/lib/session";
import { adminMoney } from "@/lib/team";
import { PRODUCT_NAME, PROVIDER_NAME, teamWhen } from "@/lib/team-words";

export const metadata: Metadata = { title: "Money · Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

const thisMonth = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 7);
const monthName = (m: string) => new Date(`${m}-15T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });

export default async function MoneyPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const [v, sp] = await Promise.all([requireAdmin(), searchParams]);
  const month = /^20\d\d-(0[1-9]|1[0-2])$/.test(sp.month ?? "") ? sp.month! : thisMonth();
  const { rows, months } = await adminMoney(v.id, month);
  const paid = rows.filter((r) => r.status === "paid");
  const kept = paid.filter((r) => !r.refunded);
  const sum = (x: typeof rows) => x.reduce((a, r) => a + r.amount, 0);
  const products = [...new Set(kept.map((r) => r.product))].map((p) => ({ p, n: kept.filter((r) => r.product === p) })).sort((a, b) => sum(b.n) - sum(a.n));
  const list = months.some((m) => m.month === thisMonth()) ? months : [{ month: thisMonth(), payments: 0, paid: 0, refunded: 0 }, ...months];
  const top = Math.max(1, ...list.map((m) => m.paid - m.refunded));

  return (
    <div className="container-page py-8 grid gap-6">
      <TeamHead at="money" title={monthName(month)}>
        <p className="text-muted">To record cash or a refund, open the person&apos;s page.</p>
      </TeamHead>
      <div className="grid gap-8 lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start">
        <div className="grid gap-6">
          <section className="card p-5 grid gap-3" aria-labelledby="sum-h">
            <h2 id="sum-h" className="sr-only">This month</h2>
            <p><span className="font-display text-4xl font-semibold">{rupees(sum(kept))}</span> <span className="text-muted">from {kept.length} {kept.length === 1 ? "payment" : "payments"}</span></p>
            {products.length > 0 && (
              <dl className="grid gap-1.5 text-sm">
                {products.map(({ p, n }) => <div key={p} className="flex justify-between gap-4"><dt>{PRODUCT_NAME[p] ?? p} <span className="text-muted">× {n.length}</span></dt><dd className="font-semibold">{rupees(sum(n))}</dd></div>)}
              </dl>
            )}
            {paid.length > kept.length && <p className="text-sm text-muted">Refunded: {rupees(sum(paid) - sum(kept))}</p>}
          </section>
          <section className="grid gap-2" aria-labelledby="months-h">
            <h2 id="months-h" className="font-sans tracking-normal text-base font-bold">Months</h2>
            <ul className="grid gap-1">
              {list.map((m) => (
                <li key={m.month}>
                  <Link href={`/admin/money?month=${m.month}`} aria-current={m.month === month ? "page" : undefined}
                    className={`relative flex justify-between gap-4 overflow-hidden rounded-[10px] px-3 py-2 text-sm no-underline text-ink hover:bg-sunken ${m.month === month ? "font-bold ring-1 ring-rose" : ""}`}>
                    <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-rose-soft" style={{ width: `${((m.paid - m.refunded) / top) * 100}%` }} />
                    <span className="relative">{monthName(m.month)}</span><span className="relative">{rupees(m.paid - m.refunded)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <section className="grid gap-3" aria-labelledby="pay-h">
          <h2 id="pay-h" className="font-sans tracking-normal text-base font-bold">Payments</h2>
          {rows.length === 0 ? <p className="text-muted">No payments in this month.</p> : (
            <ul className="card divide-y divide-line text-sm">
              {rows.map((y) => (
                <li key={y.order} className="p-3 sm:px-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p>
                    {y.user_id ? <Link href={`/admin/people/${y.user_id}`} className="font-semibold">{y.name}</Link> : <span className="text-muted">Deleted account</span>}
                    {" · "}{PRODUCT_NAME[y.product] ?? y.product}
                    {y.refunded ? <span className="badge badge-warn ml-2">Refunded</span> : y.status !== "paid" && <span className="badge badge-muted ml-2">{y.status === "failed" ? "Did not go through" : "Not paid yet"}</span>}
                    <span className="block text-muted">{teamWhen(y.at)} · {PROVIDER_NAME[y.provider] ?? y.provider}</span>
                  </p>
                  <p className={`font-semibold ${y.status === "paid" && !y.refunded ? "" : "text-muted line-through"}`}>{rupees(y.amount)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
