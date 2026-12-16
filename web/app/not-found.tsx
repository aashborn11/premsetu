import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-narrow max-w-md py-20 grid gap-4 text-center justify-items-center">
      <h1 className="text-3xl font-semibold">Page not found</h1>
      <p className="text-muted">This page doesn&apos;t exist, or the profile is no longer available.</p>
      <div className="flex gap-3">
        <Link href="/" className="btn btn-primary">Home</Link>
        <Link href="/browse" className="btn btn-secondary">Browse profiles</Link>
      </div>
    </div>
  );
}
