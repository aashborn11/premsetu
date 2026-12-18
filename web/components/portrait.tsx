// What shows in place of a photo: a muted paper tone with a window-arch outline and the
// person's initials, the same colours every time for the same person. Decorative only
// (aria-hidden); the name is always written next to it. Earthy tones on purpose: a
// placeholder should sit quietly next to real photos, not compete with them.

const PALETTE = [
  // [background, arch, ink]
  ["#eadfd2", "#f4ece2", "#7a5a44"],
  ["#e7d6d6", "#f2e6e5", "#7d4552"],
  ["#dde2d3", "#ebeee3", "#53613f"],
  ["#e9dcc0", "#f3ead6", "#7b6230"],
  ["#d9e0e3", "#e9eef0", "#445a66"],
  ["#e6d9e2", "#f1e8ee", "#6c4a62"],
] as const;

/** [background, ink] for a person: used by avatars and the share preview too. */
export function tone(id: string): readonly [string, string] {
  const p = palette(id);
  return [p[0], p[2]];
}

function palette(id: string) {
  const n = [...id].reduce((a, ch) => a + ch.charCodeAt(0), 0) % PALETTE.length;
  return PALETTE[n]!;
}

export function initialsOf(name: string) {
  return name.split(" ").filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
}

export function Portrait({ id, name, className = "", textSize = "text-5xl", children }: {
  id: string;
  name: string;
  className?: string;
  textSize?: string;
  children?: React.ReactNode;
}) {
  const [bg, arch, ink] = palette(id);
  return (
    <div className={`overflow-hidden grid place-items-center select-none ${className || "relative"}`} style={{ background: bg }}>
      <svg aria-hidden="true" viewBox="0 0 400 500" preserveAspectRatio="xMidYMin slice" className="absolute inset-0 size-full">
        <path d="M70 520 V230 C70 140 130 82 200 82 C270 82 330 140 330 230 V520 Z" fill={arch} />
        <path d="M88 520 V234 C88 152 140 100 200 100 C260 100 312 152 312 234 V520" fill="none" stroke={ink} strokeOpacity="0.18" strokeWidth="2" />
      </svg>
      <span aria-hidden="true" className={`relative font-display font-medium tracking-wide ${textSize}`} style={{ color: ink }}>
        {initialsOf(name)}
      </span>
      {children}
    </div>
  );
}
