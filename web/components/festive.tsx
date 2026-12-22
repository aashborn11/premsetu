/**
 * Gentle festive marks, drawn here (no image licences): a marigold-and-mango-leaf toran, a small rangoli
 * divider and a few floating petals. All decorative (aria-hidden), all in the palette's soft tones.
 */

/** A toran: the marigold and mango-leaf garland of an Indian doorway, repeated across (picture: scripts/art). */
export function Toran({ className = "", tall = false }: { className?: string; /** Kept for callers; the picture needs no id. */ id?: string; tall?: boolean }) {
  return <div aria-hidden="true" className={`toran ${tall ? "toran-tall" : ""} ${className}`} />;
}

/** A small rangoli flower between two hairlines: a quiet section divider. */
export function Rangoli({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`flex items-center justify-center gap-3 ${className}`}>
      <span className="h-px w-16 sm:w-24 bg-gradient-to-r from-transparent to-gold" />
      <svg width="34" height="34" viewBox="-17 -17 34 34">
        {Array.from({ length: 8 }, (_, i) => (
          <ellipse key={i} rx="3.2" ry="7.5" cy="-8" fill={i % 2 ? "#e9a23b" : "#d98c8c"} opacity="0.85" transform={`rotate(${i * 45})`} />
        ))}
        <circle r="4" fill="#9b2d40" />
        <circle r="1.6" fill="#fcefd6" />
      </svg>
      <span className="h-px w-16 sm:w-24 bg-gradient-to-l from-transparent to-gold" />
    </div>
  );
}

/** A diya (oil lamp) mark, for small labels and empty states. */
export function Diya({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 32 32" className={className}>
      <path d="M16 3 C13 8 13 11 16 13 C19 11 19 8 16 3 Z" fill="#e9a23b" />
      <path d="M16 6.5 C14.8 9 15 10.5 16 11.4 C17 10.5 17.2 9 16 6.5 Z" fill="#fcefd6" />
      <path d="M3 17 H29 C28 24 23 28 16 28 C9 28 4 24 3 17 Z" fill="#b5553a" />
      <path d="M6 17 H26" stroke="#e9a23b" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M9 22 q7 3 14 0" fill="none" stroke="#f3dfc4" strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />
    </svg>
  );
}

/** A few marigold petals drifting down in front of a picture. Still (and unseen) when motion is reduced. */
export function Petals({ className = "" }: { className?: string }) {
  // left %, delay s, duration s, size px, colour
  const p: [number, number, number, number, string][] = [
    [6, 0, 15, 9, "#ef9f2f"], [19, -7, 18, 7, "#d9486a"], [33, -3, 16, 8, "#f6bf4a"], [47, -11, 20, 7, "#ef9f2f"],
    [61, -5, 17, 9, "#d9486a"], [74, -13, 19, 7, "#f6bf4a"], [86, -9, 16, 8, "#ef9f2f"], [95, -2, 21, 7, "#d9486a"],
  ];
  return (
    <div aria-hidden="true" className={`petals ${className}`}>
      {p.map(([x, d, t, s, c]) => (
        <i key={x} style={{ left: `${x}%`, width: s, height: s * 1.7, background: c, animationDelay: `${d}s`, animationDuration: `${t}s` }} />
      ))}
    </div>
  );
}
