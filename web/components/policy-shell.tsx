import Link from "next/link";

// Shared layout for the legal pages (ported from v1 PolicyShell.jsx).
export function PolicyShell({
  title,
  subtitle,
  lastUpdated,
  children,
}: {
  title: string;
  subtitle?: string;
  lastUpdated: string;
  children: React.ReactNode;
}) {
  return (
    <div className="container-narrow max-w-3xl py-12 grid gap-6">
      <header className="grid gap-2">
        <p className="text-sm font-semibold text-muted">Legal</p>
        <h1 className="text-3xl md:text-4xl font-semibold">{title}</h1>
        {subtitle && <p className="text-lg text-muted">{subtitle}</p>}
        <p className="text-sm text-muted">Last updated: {lastUpdated}</p>
      </header>
      <div className="card p-6 md:p-8 prose-legal">{children}</div>
      <Link href="/" className="btn btn-secondary justify-self-start">Back to home</Link>
    </div>
  );
}

export function PolicySection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2>{title}</h2>
      {children}
    </section>
  );
}
