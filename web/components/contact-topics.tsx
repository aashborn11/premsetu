"use client";

import { useState } from "react";
import { Mail } from "lucide-react";

export type Topic = { label: string; subject: string; body: string };

/** Tap what it's about; the email opens with the subject and the few lines we need already in it. */
export function ContactTopics({ email, title, cta, topics }: { email: string; title: string; cta: string; topics: Topic[] }) {
  const [pick, setPick] = useState(0);
  const tp = topics[pick]!;
  const href = `mailto:${email}?subject=${encodeURIComponent(tp.subject)}&body=${encodeURIComponent(tp.body)}`;
  return (
    <section className="card p-5 grid gap-3" aria-labelledby="ct-topic">
      <h2 id="ct-topic" className="font-semibold text-lg">{title}</h2>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-labelledby="ct-topic">
        {topics.map((x, i) => (
          <label key={x.label} className="chip chip-sm">
            <input type="radio" name="ct-topic" checked={i === pick} onChange={() => setPick(i)} />
            {x.label}
          </label>
        ))}
      </div>
      <a href={href} className="btn btn-primary justify-self-start no-underline">
        <Mail size={17} aria-hidden="true" />{cta}
      </a>
    </section>
  );
}
