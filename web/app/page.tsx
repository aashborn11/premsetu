import Link from "next/link";
import { Check } from "lucide-react";
import { browse } from "@/lib/data";
import { currentViewer } from "@/lib/session";
import { ProfileCard } from "@/components/profile-card";
import { PremSetuMark } from "@/components/logo";

export const dynamic = "force-dynamic";

const STEPS = [
  { title: "Create a free profile", body: "Tell us about yourself and your family. It takes about ten minutes." },
  { title: "We check it", body: "A person reads every profile before it goes live, usually within a day." },
  { title: "Connect when both agree", body: "Send interest. When the other person accepts, you both see each other's phone number." },
];

const FAQ = [
  {
    q: "What does membership cost?",
    a: "₹499, paid once. There is no monthly fee and nothing renews. You can create a profile and look around for free.",
  },
  {
    q: "Who can see my phone number?",
    a: "Only members you have a mutual match with: you sent interest and they accepted, or the other way round. Nobody else, ever.",
  },
  {
    q: "Who can see my photo and full profile?",
    a: "Signed-out visitors see only your first name, age, city, religion and work. Members see your full profile and photo once our team has approved it.",
  },
  {
    q: "Can I hide or delete my profile?",
    a: "Yes. Hide it any time from My PremSetu, or delete your account and everything in it for good.",
  },
  {
    q: "Is PremSetu only for one community?",
    a: "No. PremSetu is for every religion, community and state in India.",
  },
];

export default async function Home({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const [{ deleted }, viewer] = await Promise.all([searchParams, currentViewer()]);
  const { cards, total } = await browse(viewer, { minAge: 18, maxAge: 80, page: 1 });

  return (
    <>
      {deleted && (
        <div className="container-page pt-6">
          <p className="notice notice-ok" role="status">Your account and everything in it has been deleted.</p>
        </div>
      )}

      <section className="container-page grid gap-10 py-14 md:py-20 md:grid-cols-[1.15fr_0.85fr] md:items-center">
        <div className="grid gap-6">
          <h1 className="font-display text-4xl md:text-[3.25rem] font-semibold">
            Find a life partner your family will trust.
          </h1>
          <p className="text-lg text-muted max-w-xl">
            Matrimony for every community in India. Real people, checked by our team. Phone numbers stay private until both sides say yes.
          </p>
          <div className="flex flex-wrap gap-3">
            {viewer ? (
              <>
                <Link href="/browse" className="btn btn-primary">Browse profiles</Link>
                <Link href="/me" className="btn btn-secondary">My PremSetu</Link>
              </>
            ) : (
              <>
                <Link href="/register" className="btn btn-primary">Create free profile</Link>
                <Link href="/browse" className="btn btn-secondary">Look around first</Link>
              </>
            )}
          </div>
          <ul className="grid gap-2 sm:grid-cols-3 text-sm font-medium">
            {["₹499 once, no renewals", "Every profile checked", "Numbers private until you both agree"].map((t) => (
              <li key={t} className="flex gap-2 items-start">
                <Check size={18} className="text-ok shrink-0 mt-0.5" aria-hidden="true" />
                {t}
              </li>
            ))}
          </ul>
        </div>
        <div className="hidden md:grid place-items-center">
          <div className="card w-full max-w-sm p-8 grid gap-4 justify-items-center text-center">
            <PremSetuMark size={96} />
            <p className="font-display text-2xl" lang="hi">रिश्ता नहीं, जीवन का सेतु</p>
            <p className="text-muted">Not just a match: a bridge for a whole life.</p>
          </div>
        </div>
      </section>

      {cards.length > 0 && (
        <section className="container-page py-10 grid gap-6" aria-labelledby="recent">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="recent" className="text-2xl font-semibold">People on PremSetu</h2>
              <p className="text-muted">{total} approved {total === 1 ? "profile" : "profiles"}{viewer?.seeking ? " you can see" : ""}.</p>
            </div>
            <Link href="/browse" className="btn btn-secondary">See everyone</Link>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cards.slice(0, 6).map((c) => <ProfileCard key={c.id} card={c} isMember={!!viewer?.isMember} />)}
          </ul>
        </section>
      )}

      <section className="bg-surface border-y border-line mt-10" aria-labelledby="how">
        <div className="container-page py-14 grid gap-8">
          <h2 id="how" className="text-2xl font-semibold">How it works</h2>
          <ol className="grid gap-6 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="grid gap-2 content-start">
                <span className="grid place-items-center size-9 rounded-full bg-rose-soft text-rose-ink font-bold" aria-hidden="true">{i + 1}</span>
                <h3 className="font-semibold text-lg">{s.title}</h3>
                <p className="text-muted">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-page py-14 grid gap-8 md:grid-cols-2" aria-labelledby="price">
        <div className="grid gap-3 content-start">
          <h2 id="price" className="text-2xl font-semibold">One price, paid once</h2>
          <p className="text-muted">Look around for free. Become a member to see full profiles and photos, and to send interest.</p>
          <Link href="/membership" className="btn btn-primary justify-self-start">See membership</Link>
        </div>
        <div className="card p-6 grid gap-4">
          <p><span className="text-4xl font-bold">₹499</span> <span className="text-muted">once</span></p>
          <ul className="grid gap-2">
            {["Full profiles and photos", "Send and accept interest", "Phone number when you both agree", "No renewals, no hidden fees"].map((t) => (
              <li key={t} className="flex gap-2"><Check size={18} className="text-ok mt-0.5 shrink-0" aria-hidden="true" />{t}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container-narrow pb-16 grid gap-4" aria-labelledby="faq">
        <h2 id="faq" className="text-2xl font-semibold">Questions</h2>
        <div className="card divide-y divide-line">
          {FAQ.map((f) => (
            <details key={f.q} className="group px-5 py-4">
              <summary className="cursor-pointer font-semibold list-none flex justify-between gap-4 [&::-webkit-details-marker]:hidden">
                {f.q}
                <span aria-hidden="true" className="text-muted group-open:rotate-45 transition-transform">+</span>
              </summary>
              <p className="mt-2 text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
