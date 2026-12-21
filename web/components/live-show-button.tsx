"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { browseCountAction } from "@/app/actions";

// "Show 12 people" that updates while filters change (Airbnb-style), so an empty search is visible before submitting.
// Without JavaScript it is a plain submit button showing the current count.
export function LiveShowButton({ initial, labels, className }: {
  initial: number;
  labels: { n: string; one: string; none: string };
  className?: string;
}) {
  const btn = useRef<HTMLButtonElement>(null);
  const [count, setCount] = useState(initial);
  const [pending, start] = useTransition();
  useEffect(() => {
    const form = btn.current?.form;
    if (!form) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const recount = () => {
      clearTimeout(timer);
      timer = setTimeout(() => start(async () => { const n = await browseCountAction(new FormData(form)); if (n !== null) setCount(n); }), 350);
    };
    form.addEventListener("input", recount);
    form.addEventListener("change", recount);
    return () => { clearTimeout(timer); form.removeEventListener("input", recount); form.removeEventListener("change", recount); };
  }, []);
  const label = count === 0 ? labels.none : count === 1 ? labels.one : labels.n.split("{n}").join(String(count));
  return (
    <button ref={btn} type="submit" data-count={count} aria-busy={pending}
            className={`${className ?? ""} transition-opacity ${pending ? "opacity-80" : ""}`}>
      {label}
    </button>
  );
}
