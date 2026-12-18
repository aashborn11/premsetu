import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BUSINESS } from "@/lib/business";

export const metadata: Metadata = { title: "About us" };

const ABOUT_ART = ["arjun", "aditi", "rohan"];

export default function AboutPage() {
  return (
    <div className="container-narrow max-w-3xl py-12 grid gap-8">
      <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div className="grid gap-3">
          <h1 className="text-3xl md:text-4xl font-semibold">About PremSetu</h1>
          <p className="text-lg text-muted">
            A matrimonial service for families from every community in India. For marriage only: not for dating.
          </p>
        </div>
        {/* Illustrated sample people (see CREDITS.md), the same arched windows as the home page. */}
        <figure aria-hidden="true" className="flex items-end gap-2.5 justify-self-start sm:justify-self-end">
          {ABOUT_ART.map((name, i) => (
            <span
              key={name}
              className={`relative block overflow-hidden rounded-t-full border-4 border-surface outline outline-1 outline-[#c9a24a]/45 shadow-[var(--shadow-card)] ${i === 1 ? "w-24 aspect-[3/5]" : "w-20 aspect-[3/4.3]"}`}
            >
              <Image src={`/art/${name}.webp`} alt="" fill sizes="6rem" className="object-cover object-top" />
            </span>
          ))}
        </figure>
      </div>

      <section className="grid gap-3" aria-labelledby="why">
        <h2 id="why" className="text-xl font-semibold">Why we started</h2>
        <p>
          PremSetu grew out of a family that has helped arrange marriages through people it knows for many years. We
          built the website so families can find each other the same careful way: real people, checked by a person, with
          phone numbers shared only when both sides say yes.
        </p>
      </section>

      <section className="grid gap-3" aria-labelledby="how">
        <h2 id="how" className="text-xl font-semibold">How it works</h2>
        <ol className="grid gap-4">
          {[
            <>Anyone can make a free profile, for themselves or, with their agreement, for a son, daughter, brother,
              sister, relative or friend.</>,
            <>Our team reads every profile, every change and every photo before anyone else sees it.</>,
            <>Membership is a single payment of {BUSINESS.price}. It never expires and never renews.</>,
            <>Members send interest. When both people say yes, each sees the other&apos;s phone number, and the families
              take it from there.</>,
            <>Everything works in English and Hindi.</>,
          ].map((item, i) => (
            <li key={i} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-2 border-t border-line pt-3">
              <span aria-hidden="true" className="font-display text-xl font-semibold text-saffron-ink leading-snug">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="card p-6 grid gap-2" aria-labelledby="who">
        <h2 id="who" className="text-xl font-semibold">Who runs PremSetu</h2>
        <p>
          PremSetu is run by <strong>{BUSINESS.owner}</strong>, sole proprietor, trading as {BUSINESS.trade}, from{" "}
          {BUSINESS.address}.
        </p>
        <p>
          Email <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a> · Phone {BUSINESS.phone} ({BUSINESS.hours})
        </p>
      </section>

      <p className="text-muted">
        <Link href="/safety">Safety tips</Link> · <Link href="/terms">Terms</Link> · <Link href="/privacy">Privacy</Link> ·{" "}
        <Link href="/refund">Refunds</Link> · <Link href="/delivery">Service delivery</Link> · <Link href="/contact">Contact</Link>
      </p>
    </div>
  );
}
