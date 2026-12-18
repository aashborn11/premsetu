"use client";

import "./globals.css";

// Shown only if the root layout itself fails, so it brings its own <html> and cannot read the
// language cookie: it says everything in English and Hindi.
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en-IN">
      <body className="min-h-dvh grid place-items-center bg-page text-ink p-6">
        <main className="max-w-md grid gap-4 text-center justify-items-center">
          <h1 className="text-3xl font-semibold">Something went wrong</h1>
          <p lang="hi" className="text-xl">कुछ गड़बड़ हो गई</p>
          <p className="text-muted">Nothing you did caused this. Please try again in a moment.</p>
          {error.digest && <p className="text-xs text-muted">Reference: {error.digest}</p>}
          <div className="flex flex-wrap justify-center gap-3">
            <button type="button" className="btn btn-primary" onClick={reset}>Try again · फिर कोशिश करें</button>
            {/* A full page load, not client navigation: the app shell is what failed. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="btn btn-secondary">Home · होम</a>
          </div>
        </main>
      </body>
    </html>
  );
}
