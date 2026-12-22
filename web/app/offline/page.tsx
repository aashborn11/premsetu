import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Offline", robots: { index: false } };

// Shown by the service worker (public/sw.js) when a page cannot load. Both languages at once,
// because it is saved once and shown later, whatever language the person picked.
export default function OfflinePage() {
  return (
    <div className="container-narrow max-w-md py-20 grid gap-5 text-center justify-items-center">
      {/* A plain address (not the image optimiser), so the service worker can keep this one picture for offline. */}
      {/* eslint-disable-next-line @next/next/no-img-element -- see above */}
      <img src="/art/scenes/mark-search.webp" alt="" width={176} height={176} className="size-44" />
      <h1 className="text-3xl font-semibold">You are offline</h1>
      <p className="text-muted text-lg">Check your internet, then try again.</p>
      <p className="text-muted text-lg" lang="hi">इंटरनेट बंद है। इंटरनेट चालू करके फिर से कोशिश करें।</p>
      {/* An empty address reloads the page the person was trying to open. */}
      <a href="" className="btn btn-primary btn-lg">Try again · फिर से कोशिश करें</a>
      <Link href="/" className="font-semibold">Home · होम</Link>
    </div>
  );
}
