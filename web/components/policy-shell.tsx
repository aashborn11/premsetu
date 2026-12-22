import Link from "next/link";
import { PageHero } from "./page-hero";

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
    <>
    <PageHero narrow eyebrow="Legal" title={title} art="papers" lead={<>
      {subtitle && <p>{subtitle}</p>}
      <p className="text-sm">Last updated: {lastUpdated}</p>
    </>} />
    <div className="container-narrow max-w-3xl pt-5 pb-12 grid gap-6">
      <div className="card p-6 md:p-8 prose-legal">{children}</div>
      <Link href="/" className="btn btn-secondary justify-self-start">Back to home</Link>
    </div>
    </>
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
