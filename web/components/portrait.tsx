// What shows in place of a photo: a piece of cloth (one of six Indian prints and weaves, in
// one of six quiet colours) with the person's initials, the same every time for the same
// person, so a page of hidden photos still looks like different people. Decorative only
// (aria-hidden); the name is always written next to it. Earthy tones on purpose: a
// placeholder should sit quietly next to real photos, not compete with them.

const PALETTE = [
  // [cloth, the round for the initials, ink]
  ["#eadfd2", "#f4ece2", "#7a5a44"],
  ["#e7d6d6", "#f2e6e5", "#7d4552"],
  ["#dde2d3", "#ebeee3", "#53613f"],
  ["#e9dcc0", "#f3ead6", "#6b5326"],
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

/** Which print, 1 to 6. Counted differently from the colour, so two people who share a colour rarely share a print. */
export function clothOf(id: string) {
  return ([...id].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7) % 6) + 1;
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
    <div data-cloth={clothOf(id)} className={`portrait cloth overflow-hidden grid place-items-center select-none ${className || "relative"}`} style={vars}>
      <span aria-hidden="true" className={`cloth-face pt-ink leading-none font-display font-medium ${textSize}`}>
        {initialsOf(name)}
      </span>
      {children}
    </div>
  );
}
