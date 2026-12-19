/**
 * Gentle festive marks, drawn here (no image licences): a marigold-and-mango-leaf toran, a small rangoli
 * divider and a few floating petals. All decorative (aria-hidden), all in the palette's soft tones.
 */

/** A toran (door garland): a swag of string with mango leaves and strands of marigolds, repeated across. */
export function Toran({ className = "", id = "toran", tall = false }: { className?: string; id?: string; tall?: boolean }) {
  const h = tall ? 78 : 58;
  return (
    <svg aria-hidden="true" focusable="false" className={`block w-full pointer-events-none ${className}`} height={h} preserveAspectRatio="xMidYMin slice">
      <defs>
        <g id={`${id}-flower`}>
          <circle r="6.6" fill="#eeb04c" />
          <circle r="4.8" fill="none" stroke="#d47a28" strokeWidth="2" strokeDasharray="1.6 1.2" />
          <circle r="2.4" fill="#e39a33" />
          <circle r="1.2" fill="#a9521c" />
        </g>
        <path id={`${id}-leaf`} d="M0 0 C -8 9 -7 20 0 27 C 7 20 8 9 0 0 Z" fill="#6f9a6f" />
        <pattern id={`${id}-p`} width="84" height={h} patternUnits="userSpaceOnUse">
          {/* the string, sagging between two knots */}
          <path d="M0 5 Q42 20 84 5" fill="none" stroke="#c9973f" strokeWidth="1.4" />
          {/* leaves hang from the knots (half at each edge, so the tiles join into whole leaves) */}
          <use href={`#${id}-leaf`} x="0" y="5" />
          <use href={`#${id}-leaf`} x="84" y="5" />
          <path d="M0 7 L0 28 M84 7 L84 28" stroke="#3f6a48" strokeWidth="0.9" opacity="0.55" />
          {/* a strand of marigolds from the middle of the swag */}
          <line x1="42" y1="12" x2="42" y2={tall ? 70 : 52} stroke="#c9973f" strokeWidth="0.9" />
          <use href={`#${id}-flower`} x="42" y="21" />
          <use href={`#${id}-flower`} x="42" y="35" />
          {tall ? <><use href={`#${id}-flower`} x="42" y="49" /><circle cx="42" cy="60" r="3" fill="#d98c8c" /><path d="M42 63 l-2.5 7 h5 z" fill="#c9973f" /></>
            : <><circle cx="42" cy="46" r="2.6" fill="#d98c8c" /><path d="M42 49 l-2 5 h4 z" fill="#c9973f" /></>}
        </pattern>
      </defs>
      <rect width="100%" height={h} fill={`url(#${id}-p)`} />
    </svg>
  );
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

/** A few marigold petals drifting behind a hero (very soft). */
export function Petals({ className = "" }: { className?: string }) {
  const p: [number, number, number, string][] = [
    [8, 18, 20, "#e9a23b"], [18, 70, -30, "#d98c8c"], [30, 30, 50, "#e9a23b"], [70, 12, -10, "#d98c8c"],
    [82, 62, 35, "#e9a23b"], [92, 28, -45, "#d98c8c"], [55, 82, 15, "#e9a23b"], [44, 8, 70, "#d98c8c"],
  ];
  return (
    <svg aria-hidden="true" className={`absolute inset-0 w-full h-full pointer-events-none ${className}`} preserveAspectRatio="none" viewBox="0 0 100 100">
      {p.map(([x, y, r, c], i) => (
        <ellipse key={i} cx={x} cy={y} rx="0.9" ry="1.7" fill={c} opacity="0.35" transform={`rotate(${r} ${x} ${y})`} />
      ))}
    </svg>
  );
}
