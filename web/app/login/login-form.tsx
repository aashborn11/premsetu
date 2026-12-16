"use client";

import { useActionState } from "react";
import Link from "next/link";
import { loginAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";

export function LoginForm({ next }: { next: string }) {
  const [s, action] = useActionState<FormState, FormData>(loginAction, {});
  const v = s.values ?? {};
  return (
    <form action={action} className="grid gap-5">
      <input type="hidden" name="next" value={next} />
      {s.errors?.form && <p className="notice notice-bad" role="alert">{s.errors.form}</p>}
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" className="input" autoComplete="email" defaultValue={v.email} required aria-invalid={!!s.errors?.email} />
        {s.errors?.email && <p className="error">{s.errors.email}</p>}
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" className="input" autoComplete="current-password" required aria-invalid={!!s.errors?.password} />
        {s.errors?.password && <p className="error">{s.errors.password}</p>}
      </div>
      <SubmitButton pending="Logging in…">Log in</SubmitButton>
      <p className="text-center text-muted">New here? <Link href="/register">Create a free profile</Link></p>
    </form>
  );
}
