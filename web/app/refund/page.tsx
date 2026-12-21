import { rupees } from "@/lib/fields";
import { pricePaise } from "@/lib/plans";
import type { Metadata } from "next";
import Link from "next/link";
import { PolicyShell, PolicySection } from "@/components/policy-shell";
import { BUSINESS } from "@/lib/business";

// Binding text: English only. Keep in step with the membership and payment flow.
export const metadata: Metadata = { title: "Refund policy" };

export default function Page() {
  return (
    <PolicyShell
      title="Refund & Cancellation Policy"
      subtitle="Please read this before you buy a PremSetu membership."
      lastUpdated={BUSINESS.legalUpdated}
    >
      <PolicySection title="1. What you buy">
        <p>
          There are two kinds of payment, each paid once. The <strong>registration fee</strong> (currently {rupees(pricePaise("registration"))})
          lets your profile go live after our check. A <strong>plan</strong> (Silver for 3 months, Gold for 6 months or Setu Sathi
          for 12 months) lets you see full approved profiles and photos, send interest, and see the phone number of anyone you
          match with, until the plan ends. Prices include applicable taxes; the amount shown on the
          <Link href="/membership"> Membership</Link> page at the time of payment applies. Plans never renew by themselves:
          nothing is charged again unless you choose to buy again.
        </p>
        <p>You can pay in either of two ways:</p>
        <ul>
          <li><strong>Through the payment gateway</strong> (Cashfree Payments) by UPI, card or net banking. Membership
            starts as soon as the gateway confirms the payment.</li>
          <li><strong>By UPI directly</strong> to the UPI ID on the Membership page, then sending us the 12-digit UTR.
            Membership starts when our team matches the payment to our bank statement, normally within a few hours
            between 9 am and 9 pm. Please do not pay twice while you wait.</li>
        </ul>
      </PolicySection>

      <PolicySection title="2. When we refund in full">
        <ul>
          <li><strong>Charged twice</strong> for the same membership (for example two payments, or a gateway payment and a
            UPI payment). We refund every payment after the first.</li>
          <li><strong>Paid, but membership was not switched on</strong> because of a fault on our side, or because we could
            not match a direct UPI payment to your account. Gateway payments are normally settled automatically within
            24 hours; if your membership is still off after that, write to us.</li>
          <li><strong>Unauthorised payment</strong> made without your knowledge. Please also report it to your bank or UPI
            app straight away.</li>
          <li><strong>Profile not approved.</strong> If you paid and our team then decides not to approve your profile for a
            reason other than a breach of our <Link href="/terms">Terms</Link>, we refund you in full.</li>
        </ul>
      </PolicySection>

      <PolicySection title="3. When we do not refund">
        <p>
          Apart from the cases above, the fee is not refundable once membership is switched on, because the service is
          delivered the moment it is switched on. In particular we do not refund because:
        </p>
        <ul>
          <li>you did not find a match, or someone did not reply;</li>
          <li>you changed your mind, or chose not to use the membership;</li>
          <li>you hid or deleted your profile; or</li>
          <li>your account was suspended or closed for breaking our <Link href="/terms">Terms</Link>.</li>
        </ul>
      </PolicySection>

      <PolicySection title="4. How to ask for a refund">
        <p>Email <strong>{BUSINESS.email}</strong> from the email address you signed up with, and include:</p>
        <ul>
          <li>the date and amount of the payment;</li>
          <li>the UTR or bank reference from your UPI or bank app, if you have it; and</li>
          <li>a few words on what went wrong.</li>
        </ul>
        <p>
          Please ask within <strong>7 days</strong> of the payment (for an unauthorised payment, as soon as you find out,
          at any time). We reply within 2 working days and decide within 7 days.
        </p>
      </PolicySection>

      <PolicySection title="5. How the money comes back">
        <ul>
          <li>Gateway payments are refunded through Cashfree to the same card, UPI ID or bank account that paid.</li>
          <li>Direct UPI payments are refunded by UPI or bank transfer to the account that paid.</li>
          <li>We start the refund within 5 working days of approving it. Your bank may take a further 5 to 7 working days
            to show it.</li>
          <li>Refunds are in Indian Rupees. When a membership payment is refunded (other than a duplicate), the membership
            is switched off.</li>
        </ul>
      </PolicySection>

      <PolicySection title="6. Cancellation">
        <p>
          There is nothing to cancel: each payment is made once and nothing renews by itself. You can hide your profile or delete
          your account at any time under <strong>My PremSetu → Account and privacy</strong>. Deleting your account does
          not by itself give a refund (see section 3).
        </p>
      </PolicySection>

      <PolicySection title="7. Chargebacks">
        <p>
          Please write to us before disputing a payment with your bank: we usually solve problems within a day or two. A
          chargeback on a membership that was delivered and used may lead to the account being suspended.
        </p>
      </PolicySection>

      <PolicySection title="8. Contact">
        <p>
          <strong>{BUSINESS.owner}</strong> (Proprietor, {BUSINESS.trade})
          <br />
          {BUSINESS.address}
          <br />
          Email: {BUSINESS.email}
          <br />
          Phone: {BUSINESS.phone} ({BUSINESS.hours})
        </p>
        <p>
          See also: <Link href="/delivery">Service delivery policy</Link> · <Link href="/terms">Terms</Link> ·{" "}
          <Link href="/privacy">Privacy Policy</Link>
        </p>
      </PolicySection>
    </PolicyShell>
  );
}
