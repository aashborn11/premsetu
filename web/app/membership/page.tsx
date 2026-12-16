import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { env } from "@/lib/env";
import { rupees } from "@/lib/fields";
import { currentViewer } from "@/lib/session";
import { startCheckoutAction } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";

export const metadata: Metadata = { title: "Membership" };
export const dynamic = "force-dynamic";

const FREE = ["Create and keep a profile", "Browse first names and basic facts", "Accept interest someone sends you"];
const MEMBER = ["Full profiles and photos", "Send interest to anyone you like", "See phone numbers of your matches", "Paid once. Never renews"];

export default async function MembershipPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [{ status }, v] = await Promise.all([searchParams, currentViewer()]);
  const price = rupees(env().MEMBERSHIP_PRICE_PAISE);
  const mock = env().PAYMENT_PROVIDER === "mock";

  return (
    <div className="container-page py-12 grid gap-10">
      <div className="grid gap-3 max-w-2xl">
        <h1 className="text-3xl md:text-4xl font-semibold">Membership: {price}, once</h1>
        <p className="text-lg text-muted">No monthly fee. No renewal. Pay once and keep it.</p>
      </div>

      {status === "failed" && <p className="notice notice-bad" role="alert">The payment did not go through and nothing was charged. You can try again.</p>}
      {status === "pending" && <p className="notice notice-warn" role="status">Your bank has not confirmed the payment yet. This page updates within a few minutes; you don&apos;t need to pay again.</p>}

      <div className="grid gap-6 md:grid-cols-2 items-start">
        <section className="card p-6 grid gap-4" aria-labelledby="free">
          <h2 id="free" className="text-xl font-semibold">Free</h2>
          <ul className="grid gap-2">
            {FREE.map((t) => <li key={t} className="flex gap-2"><Check size={18} className="text-muted mt-0.5 shrink-0" aria-hidden="true" />{t}</li>)}
          </ul>
        </section>
        <section className="card p-6 grid gap-4 border-rose" aria-labelledby="member">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="member" className="text-xl font-semibold">Member</h2>
            <p><span className="text-3xl font-bold">{price}</span> <span className="text-muted">once</span></p>
          </div>
          <ul className="grid gap-2">
            {MEMBER.map((t) => <li key={t} className="flex gap-2"><Check size={18} className="text-ok mt-0.5 shrink-0" aria-hidden="true" />{t}</li>)}
          </ul>
          {v?.isMember ? (
            <p className="notice notice-ok">You are a member. <Link href="/browse">Browse profiles</Link></p>
          ) : v ? (
            <form action={startCheckoutAction} className="grid gap-2">
              <SubmitButton pending="Opening secure payment…">Pay {price} and become a member</SubmitButton>
              <p className="hint">
                {mock
                  ? "Test mode: no real money is charged."
                  : "You pay on Cashfree's secure page by UPI, card or net banking. We never see your card or bank details."}
              </p>
            </form>
          ) : (
            <div className="grid gap-2">
              <Link href="/register" className="btn btn-primary">Create a free profile first</Link>
              <p className="hint">Already have one? <Link href="/login?next=/membership">Log in</Link></p>
            </div>
          )}
        </section>
      </div>

      <section className="max-w-2xl grid gap-2 text-muted" aria-label="About payment">
        <p>Membership is switched on only when the payment gateway confirms the payment to our server. Your payment record is kept for accounts and tax.</p>
        <p>See the <Link href="/refund">refund policy</Link> for when we refund.</p>
      </section>
    </div>
  );
}
