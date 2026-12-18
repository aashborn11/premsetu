import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Safety tips" };

const TIPS = [
  ["Never send money", "No genuine match asks for money, for any reason: a medical bill, a visa, customs fees, a gift. If someone asks, stop talking and report them."],
  ["Talk on the phone before you meet", "A video call is better still. Someone who keeps avoiding calls may not be who they say."],
  ["Meet in a public place", "Bring a family member or tell one where you are going. Use your own transport."],
  ["Involve your families early", "Families talking to each other is the best check there is."],
  ["Check what you are told", "Workplace, education and family details can usually be confirmed. It is fine to ask."],
  ["Keep personal documents private", "Don't share your Aadhaar, PAN, bank details or passwords with anyone you meet here."],
] as const;

export default function SafetyPage() {
  return (
    <div className="container-narrow max-w-5xl py-12 grid gap-8">
      <div className="grid gap-2">
        <h1 className="text-3xl md:text-4xl font-semibold">Staying safe</h1>
        <p className="text-lg text-muted">
          Our team checks every profile before it goes live, but no check is perfect. These habits protect you.
        </p>
      </div>
      <ol className="grid gap-4 md:grid-cols-2">
        {TIPS.map(([t, b], i) => (
          <li key={t} className="card p-5 grid grid-cols-[3rem_1fr] gap-4 content-start">
            <span className="font-display text-4xl font-semibold leading-none text-saffron-ink" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
            <div className="grid gap-1">
              <h2 className="font-semibold text-lg">{t}</h2>
              <p className="text-muted">{b}</p>
            </div>
          </li>
        ))}
      </ol>
      <section className="rounded-[20px] bg-plum text-white p-6 md:p-8 grid gap-2 [&_a]:text-white [&_a]:font-bold" aria-labelledby="report">
        <h2 id="report" className="font-semibold text-2xl text-white">If something feels wrong</h2>
        <p>Use “Report this profile” on their page, or <Link href="/contact">contact us</Link>. We read every report and act within a day.</p>
        <p className="text-white/80">In an emergency call <a href="tel:112">112</a>. For online fraud call the cyber crime helpline <a href="tel:1930">1930</a> or visit cybercrime.gov.in.</p>
      </section>
    </div>
  );
}
