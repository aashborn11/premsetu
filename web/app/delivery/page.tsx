import type { Metadata } from "next";
import Link from "next/link";
import { PolicyShell, PolicySection } from "@/components/policy-shell";
import { BUSINESS } from "@/lib/business";

// Shipping & delivery policy, as payment gateways ask for. PremSetu sells only an online service.
export const metadata: Metadata = { title: "Service delivery policy" };

export default function Page() {
  return (
    <PolicyShell
      title="Service Delivery Policy"
      subtitle="How and when PremSetu registration and membership are delivered. Nothing is shipped."
      lastUpdated={BUSINESS.legalUpdated}
    >
      <PolicySection title="1. What is delivered">
        <p>
          PremSetu sells online services at {BUSINESS.site}: a one-time <strong>registration</strong> (your profile can
          go live after our check) and <strong>membership plans</strong> (Silver, Gold and Setu Sathi). Setu Sathi also
          includes help from our team by phone during working hours. There are no physical goods, and nothing is shipped
          or couriered to you.
        </p>
      </PolicySection>
      <PolicySection title="2. When it is delivered">
        <ul>
          <li><strong>Paid through the payment gateway:</strong> registration or membership is switched on in your account as soon as the
            gateway confirms the payment, normally within a minute. If your bank confirms late, it is switched on when
            the confirmation arrives, usually within 24 hours.</li>
          <li><strong>Paid by UPI directly:</strong> it is switched on when our team matches your UTR to our bank
            statement, normally within a few hours between 9 am and 9 pm, and at the latest by the next working day.</li>
        </ul>
        <p>
          You see that you are a member on <strong>My PremSetu</strong> and on the Membership page, and we email you when it
          is switched on.
        </p>
      </PolicySection>
      <PolicySection title="3. If it is not delivered">
        <p>
          If you paid and your membership is not on within the times above, write to {BUSINESS.email} or call{" "}
          {BUSINESS.phone} ({BUSINESS.hours}) with the date, amount and UTR or bank reference. If we cannot deliver the
          membership, we refund you in full under our <Link href="/refund">Refund &amp; Cancellation Policy</Link>.
        </p>
      </PolicySection>
    </PolicyShell>
  );
}
