import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Mark, type MarkName } from "./mark";

/** "Back to …": the same small arrow link everywhere. */
export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="-ml-1 inline-flex min-h-9 w-fit items-center gap-1.5 pr-2 text-sm font-semibold no-underline hover:underline">
      <ArrowLeft size={16} aria-hidden="true" />{children}
    </Link>
  );
}

/** The top of every page under My PremSetu: the way back, the title, one short line and a small picture. */
export function MeHead({ back, href = "/me", title, lead, art, className = "", children }: {
  back: string;
  href?: string;
  title: string;
  lead?: React.ReactNode;
  art?: MarkName;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={`flex items-center justify-between gap-4 ${className}`}>
      <div className="grid min-w-0 gap-1.5 justify-items-start">
        <BackLink href={href}>{back}</BackLink>
        <h1 className="text-[2rem] md:text-4xl font-semibold">{title}</h1>
        {lead && <p className="text-muted">{lead}</p>}
        {children}
      </div>
      {art && <Mark name={art} eager className="size-20 sm:size-28" />}
    </div>
  );
}
