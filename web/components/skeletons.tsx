// Quiet outlines shown while a page loads on a slow connection: the same shapes as the real cards, no spinner.
const bar = "rounded-full bg-sunken motion-safe:animate-pulse";

export function CardSkeleton() {
  return (
    <div className="card p-2 grid gap-3" aria-hidden="true">
      <div className="aspect-[4/5] rounded-[14px] bg-sunken motion-safe:animate-pulse" />
      <div className="grid gap-2 px-2 pb-2">
        <div className={`h-4 w-2/3 ${bar}`} />
        <div className={`h-3 w-1/2 ${bar}`} />
      </div>
    </div>
  );
}

export function PageSkeleton({ children }: { children: React.ReactNode }) {
  return (
    <div className="container-page py-8 md:py-10 grid gap-6" aria-busy="true">
      <span className="sr-only" role="status">Loading…</span>
      {children}
    </div>
  );
}

export const Bar = ({ className }: { className: string }) => <div className={`${bar} ${className}`} aria-hidden="true" />;
