import Link from "next/link";
import { Logo } from "./logo";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-surface">
      <div className="container-page py-10 grid gap-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="grid gap-3 content-start">
          <Logo size={26} />
          <p className="text-muted max-w-sm">
            Matrimony for families from every community in India. Every profile is checked by a person before it goes live.
          </p>
        </div>
        <nav aria-label="PremSetu" className="grid gap-2 content-start [&_a]:no-underline [&_a:hover]:underline">
          <h2 className="font-semibold">PremSetu</h2>
          <Link href="/browse">Browse profiles</Link>
          <Link href="/membership">Membership</Link>
          <Link href="/safety">Safety tips</Link>
          <Link href="/contact">Contact us</Link>
        </nav>
        <nav aria-label="Legal" className="grid gap-2 content-start [&_a]:no-underline [&_a:hover]:underline">
          <h2 className="font-semibold">Legal</h2>
          <Link href="/terms">Terms and conditions</Link>
          <Link href="/privacy">Privacy policy</Link>
          <Link href="/refund">Refund policy</Link>
        </nav>
      </div>
      <div className="border-t border-line">
        <p className="container-page py-4 text-sm text-muted">
          © {new Date().getFullYear()} PremSetu · Karmveer Singh, sole proprietor, Meerut, Uttar Pradesh
        </p>
      </div>
    </footer>
  );
}
