"use client";

import Link from "next/link";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="container-narrow max-w-md py-20 grid gap-4 text-center justify-items-center">
      <h1 className="text-3xl font-semibold">Something went wrong</h1>
      <p className="text-muted">Nothing you did caused this. Please try again in a moment.</p>
      {error.digest && <p className="text-xs text-muted">Reference: {error.digest}</p>}
      <div className="flex gap-3">
        <button type="button" className="btn btn-primary" onClick={reset}>Try again</button>
        <Link href="/" className="btn btn-secondary">Home</Link>
      </div>
    </div>
  );
}
