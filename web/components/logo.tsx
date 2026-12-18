import Image from "next/image";

// The PremSetu logo (Dec 2026): a couple holding hands over a bridge (setu), a heart and infinity knot, a lotus.
// The emblem is the owner's own artwork (public/brand/emblem*.webp, cut from the logo he supplied); the
// "Prem Setu / MATRIMONY" lettering is set in type so it stays sharp at any size.
// On dark surfaces the emblem sits on a white disc, as in the original white card.

export function PremSetuMark({ size = 32, className = "", disc = false }: { size?: number; className?: string; disc?: boolean }) {
  const img = (
    <Image
      src={size > 72 ? "/brand/emblem.webp" : "/brand/emblem-288.webp"}
      alt=""
      width={size}
      height={Math.round(size * 0.86)}
      className="object-contain"
      style={{ width: size, height: Math.round(size * 0.86) }}
      priority={size <= 72}
    />
  );
  return (
    <span
      aria-hidden="true"
      className={`ps-mark inline-grid place-items-center shrink-0 ${disc ? "rounded-full bg-white shadow-sm" : ""} ${className}`}
      style={disc ? { padding: Math.round(size * 0.14) } : undefined}
    >
      {img}
    </span>
  );
}

export function Logo({ size = 46, onDark = false, compact = false }: { size?: number; onDark?: boolean; compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <PremSetuMark size={onDark ? Math.round(size * 0.8) : size} disc={onDark} className={onDark ? "" : "ps-mark-auto"} />
      <span className="grid leading-none" lang="en">
        <span className={`font-display font-semibold tracking-tight text-[1.45rem] ${onDark ? "text-white" : "text-brand-ink"}`}>Prem Setu</span>
        {!compact && (
          <span className={`mt-1 flex items-center gap-1.5 text-[0.56rem] font-bold tracking-[0.32em] ${onDark ? "text-white/75" : "text-brand-ink/80"}`}>
            <span className="h-px w-2.5 bg-current opacity-50" aria-hidden="true" />MATRIMONY<span className="h-px w-2.5 bg-current opacity-50" aria-hidden="true" />
          </span>
        )}
      </span>
    </span>
  );
}
