import type { Metadata } from "next";
import Link from "next/link";
import { WifiOff } from "lucide-react";

export const metadata: Metadata = { title: "Offline", robots: { index: false } };

// Shown by the service worker (public/sw.js) when a page cannot load. Both languages at once,
// because it is saved once and shown later, whatever language the person picked.
export default function OfflinePage() {
  return (
    <div className="container-narrow max-w-md py-20 grid gap-5 text-center justify-items-center">
      <span className="grid place-items-center size-20 rounded-full bg-sunken text-rose" aria-hidden="true"><WifiOff size={36} /></span>
      <h1 className="text-3xl font-semibold">You are offline</h1>
      <p className="text-muted text-lg">Check your internet, then try again.</p>
      <p className="text-muted text-lg" lang="hi">इंटरनेट बंद है। इंटरनेट चालू करके फिर से कोशिश करें।</p>
      {/* An empty address reloads the page the person was trying to open. */}
      <a href="" className="btn btn-primary btn-lg">Try again · फिर से कोशिश करें</a>
      <Link href="/" className="font-semibold">Home · होम</Link>
    </div>
  );
}
