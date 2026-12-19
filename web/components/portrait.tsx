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

/** The same six tones for dark mode: a deep tint with light initials, so a placeholder
 *  doesn't glow on a dark page. Picked by the .portrait rules in globals.css. */
const PALETTE_DARK = [
  ["#2a221c", "#342a22", "#e0c6ae"],
  ["#2b1f22", "#36272b", "#e8b9c2"],
  ["#21251c", "#2a2f23", "#c5d1ad"],
  ["#2a2418", "#352d1e", "#e3cb92"],
  ["#1c2326", "#252d31", "#b6cad4"],
  ["#271f27", "#312731", "#dcbcd2"],
] as const;

/** [background, ink] for a person: used by avatars and the share preview too. */
export function tone(id: string): readonly [string, string] {
  const p = palette(id);
  return [p[0], p[2]];
}

function slot(id: string) {
  return [...id].reduce((a, ch) => a + ch.charCodeAt(0), 0) % PALETTE.length;
}

function palette(id: string) {
  return PALETTE[slot(id)]!;
}

/** Both tone sets as CSS variables, for an element with the .portrait class. */
export function toneVars(id: string): React.CSSProperties {
  const [bg, arch, ink] = palette(id);
  const [dbg, darch, dink] = PALETTE_DARK[slot(id)]!;
  return {
    "--l-bg": bg, "--l-arch": arch, "--l-ink": ink,
    "--d-bg": dbg, "--d-arch": darch, "--d-ink": dink,
  } as React.CSSProperties;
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
  const vars = toneVars(id);
  return (
    <div className={`portrait overflow-hidden grid place-items-center select-none [container-type:inline-size] ${className || "relative"}`} style={vars}>
      <svg aria-hidden="true" viewBox="0 0 400 500" preserveAspectRatio="xMidYMin slice" className="absolute inset-0 size-full">
        <path d="M70 520 V230 C70 140 130 82 200 82 C270 82 330 140 330 230 V520 Z" className="pt-arch" />
        <path d="M88 520 V234 C88 152 140 100 200 100 C260 100 312 152 312 234 V520" fill="none" className="pt-line" strokeOpacity="0.18" strokeWidth="2" />
        {/* a soft head-and-shoulders: a person is here, the photo is not shown */}
        <g className="pt-ink" fill="currentColor" opacity="0.13">
          <circle cx="200" cy="250" r="74" />
          <path d="M66 520 C66 410 124 352 200 352 C276 352 334 410 334 520 Z" />
        </g>
      </svg>
      <span aria-hidden="true" className={`pt-ink absolute inset-x-0 top-[62.5cqw] -translate-y-1/2 text-center leading-none font-display font-medium tracking-wide ${textSize}`}>
        {initialsOf(name)}
      </span>
      {children}
    </div>
  );
}
