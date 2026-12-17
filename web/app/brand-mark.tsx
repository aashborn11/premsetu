// The PremSetu mark as plain SVG for generated images (next/og), same drawing as components/logo.tsx.
export function MarkSvg({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none">
      <defs>
        <linearGradient id="g" x1="0" y1="0.2" x2="1" y2="0.8">
          <stop offset="0" stopColor="#e91e63" />
          <stop offset="0.5" stopColor="#d81b60" />
          <stop offset="1" stopColor="#f57c00" />
        </linearGradient>
      </defs>
      <circle cx="34" cy="18" r="9.5" fill="#c2185b" />
      <circle cx="86" cy="18" r="9.5" fill="#f57c00" />
      <path d="M60 112 C 18 82, 7 52, 24 35 C 37 22, 54 26, 60 44 C 66 26, 83 22, 96 35 C 113 52, 102 82, 60 112 Z" fill="url(#g)" />
      <g stroke="#fff" strokeWidth="3.4" fill="none" strokeLinecap="round">
        <path d="M40 70 Q60 55 80 70" />
        <line x1="38" y1="72" x2="82" y2="72" />
        <line x1="48" y1="65" x2="48" y2="78" />
        <line x1="60" y1="62" x2="60" y2="78" />
        <line x1="72" y1="65" x2="72" y2="78" />
      </g>
    </svg>
  );
}
