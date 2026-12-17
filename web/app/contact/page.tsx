import type { Metadata } from "next";
import Link from "next/link";
import { Mail, MapPin, Phone, ShieldAlert } from "lucide-react";
import { BUSINESS } from "@/lib/business";

export const metadata: Metadata = { title: "Contact us" };

const EMAIL = BUSINESS.email;
const PHONE = BUSINESS.phone;

export default function ContactPage() {
  return (
    <div className="container-narrow max-w-3xl py-12 grid gap-8">
      <div className="grid gap-2">
        <h1 className="text-3xl md:text-4xl font-semibold">Contact us</h1>
        <p className="text-lg text-muted">A person answers every message, usually within one or two working days.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="card p-5 grid gap-1" aria-labelledby="c-email">
          <h2 id="c-email" className="font-semibold flex gap-2 items-center"><Mail size={18} aria-hidden="true" /> Email</h2>
          <a href={`mailto:${EMAIL}`} className="font-medium break-all">{EMAIL}</a>
          <p className="text-sm text-muted">For payments, include the email you signed up with and the date you paid.</p>
        </section>
        <section className="card p-5 grid gap-1" aria-labelledby="c-phone">
          <h2 id="c-phone" className="font-semibold flex gap-2 items-center"><Phone size={18} aria-hidden="true" /> Phone</h2>
          <a href={`tel:${PHONE.replace(/\s/g, "")}`} className="font-medium">{PHONE}</a>
          <p className="text-sm text-muted">{BUSINESS.hours}.</p>
        </section>
        <section className="card p-5 grid gap-1 sm:col-span-2" aria-labelledby="c-addr">
          <h2 id="c-addr" className="font-semibold flex gap-2 items-center"><MapPin size={18} aria-hidden="true" /> Address</h2>
          <address className="not-italic">
            {BUSINESS.owner} (proprietor, {BUSINESS.trade})<br />
            {BUSINESS.addressLines[0]}<br />
            {BUSINESS.addressLines[1]}
          </address>
        </section>
      </div>

      <section className="card p-6 grid gap-2" aria-labelledby="grievance">
        <h2 id="grievance" className="font-semibold text-lg flex gap-2 items-center"><ShieldAlert size={18} aria-hidden="true" /> Grievance officer</h2>
        <p className="text-muted">
          Under the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021, and the Digital
          Personal Data Protection Act, 2023, you can raise a complaint about content or your data with:
        </p>
        <dl className="facts">
          <dt>Name</dt><dd>{BUSINESS.owner}</dd>
          <dt>Email</dt><dd><a href={`mailto:${EMAIL}`}>{EMAIL}</a></dd>
          <dt>Phone</dt><dd>{PHONE}</dd>
        </dl>
        <p>We acknowledge complaints within 24 hours and resolve them within 15 days. If you are not satisfied with our answer about your personal data, you may complain to the Data Protection Board of India.</p>
      </section>

      <p className="text-muted">
        Read the <Link href="/privacy">privacy policy</Link>, the <Link href="/terms">terms</Link> and the{" "}
        <Link href="/refund">refund policy</Link>, and the <Link href="/delivery">service delivery policy</Link>. Worried about someone you met here? See <Link href="/safety">safety tips</Link>.
      </p>
    </div>
  );
}
