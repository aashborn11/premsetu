// A small sandstone window arch with an icon inside: the quiet illustration for empty, 404 and error pages.
export function ArchFrame({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <span aria-hidden="true" className={`relative grid place-items-center w-28 h-36 text-sand-muted ${className}`}>
      <svg viewBox="0 0 120 150" className="absolute inset-0 size-full" fill="none">
        <path d="M8 150 V62 C8 30 32 8 60 8 C88 8 112 30 112 62 V150 Z" fill="var(--color-sand)" />
        <path d="M20 150 V66 C20 40 38 20 60 20 C82 20 100 40 100 66 V150" stroke="currentColor" strokeOpacity="0.35" strokeWidth="2" />
      </svg>
      <span className="relative mt-6">{children}</span>
    </span>
  );
}
