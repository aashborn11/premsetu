import Link from "next/link";
import { Menu } from "lucide-react";
import { Logo } from "./logo";
import { currentViewer } from "@/lib/session";
import { pendingReceivedCount } from "@/lib/data";
import { logoutAction } from "@/app/actions";

// Server-rendered header. The phone menu is a plain <details>, so it works without JavaScript.
export async function SiteHeader() {
  const v = await currentViewer();
  const waiting = v?.hasProfile ? await pendingReceivedCount(v.id) : 0;
  const links = (
    <>
      <Link href="/browse" className="hover:text-rose">Browse profiles</Link>
      {!v?.isMember && <Link href="/membership" className="hover:text-rose">Membership</Link>}
      {v?.isAdmin && <Link href="/admin" className="hover:text-rose">Admin</Link>}
    </>
  );
  const account = v ? (
    <>
      <Link href="/me" className="btn btn-secondary">
        My PremSetu
        {waiting > 0 && (
          <span className="ml-1 inline-grid min-w-5 h-5 place-items-center rounded-full bg-rose px-1.5 text-xs font-bold text-white">
            {waiting}<span className="sr-only"> {waiting === 1 ? "interest" : "interests"} waiting for your answer</span>
          </span>
        )}
      </Link>
      <form action={logoutAction}>
        <button className="btn btn-quiet" type="submit">Log out</button>
      </form>
    </>
  ) : (
    <>
      <Link href="/login" className="btn btn-quiet">Log in</Link>
      <Link href="/register" className="btn btn-primary">Create free profile</Link>
    </>
  );

  return (
    <header className="border-b border-line bg-surface/90 backdrop-blur supports-[backdrop-filter]:bg-surface/80 sticky top-0 z-20">
      <div className="container-page flex h-16 items-center gap-6">
        <Link href="/" aria-label="PremSetu home" className="no-underline text-ink shrink-0">
          <Logo />
        </Link>
        <nav aria-label="Main" className="hidden md:flex items-center gap-6 font-medium text-ink [&_a]:no-underline [&_a]:text-ink">
          {links}
        </nav>
        <div className="ml-auto hidden md:flex items-center gap-2">{account}</div>
        <details className="ml-auto md:hidden relative group">
          <summary className="btn btn-secondary list-none [&::-webkit-details-marker]:hidden" aria-label="Menu">
            <Menu size={20} aria-hidden="true" />
          </summary>
          <div className="absolute right-0 mt-2 w-64 card p-3 grid gap-2 shadow-lg [&_a]:no-underline">
            <nav aria-label="Main" className="grid gap-1 font-medium [&>a]:px-2 [&>a]:py-2 [&>a]:text-ink">{links}</nav>
            <div className="grid gap-2 border-t border-line pt-3 [&_.btn]:w-full [&_form]:w-full">{account}</div>
          </div>
        </details>
      </div>
    </header>
  );
}
