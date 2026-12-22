import { BODIES, signOf, type Chart } from "@/lib/astro/ephem";
import { bodyShort } from "@/lib/astro/names";
import { housePlaces } from "@/lib/astro/houses";

// North Indian chart: house 1 is the top diamond and the houses run anticlockwise.
// [x, y] of each house's label area in a 300 × 300 box.
const SPOT: [number, number][] = [
  [150, 80], [75, 36], [36, 75], [80, 150], [36, 225], [75, 266],
  [150, 222], [225, 266], [264, 225], [222, 150], [264, 75], [225, 36],
];

/**
 * The kundali the way families draw it. The first house is the ascendant's sign
 * (or the Moon's sign when the birth time is not known: a Chandra kundali).
 */
export function KundaliChart({ chart, lang, title }: { chart: Chart; lang: string; title: string }) {
  const first = signOf(chart.asc ?? chart.lon.moon);
  const inHouse: string[][] = Array.from({ length: 12 }, () => []);
  for (const b of BODIES) inHouse[(signOf(chart.lon[b]) - first + 12) % 12]!.push(bodyShort(b, lang));
  if (chart.asc !== null) inHouse[0]!.unshift(lang === "hi" ? "लग्न" : "Asc");
  return (
    <svg viewBox="0 0 300 300" role="img" aria-label={title} className="w-full max-w-[22rem] mx-auto rounded-2xl bg-[#fffaf0] dark:bg-[#2a1f17] shadow-card">
      <g fill="none" stroke="var(--color-saffron)" strokeWidth="1.6">
        <rect x="2" y="2" width="296" height="296" rx="10" />
        <path d="M2 2 L298 298 M298 2 L2 298" />
        <path d="M150 2 L298 150 L150 298 L2 150 Z" />
      </g>
      {SPOT.map(([x, y], h) => {
        const items = inHouse[h]!;
        const place = housePlaces(h, items.length, x, y);
        return (
          <g key={h} textAnchor="middle" fontFamily="inherit">
            <text x={place.label[0]} y={place.label[1]} fontSize="11" fill="var(--color-muted)">{((first + h) % 12) + 1}</text>
            {items.map((s, i) => (
              <text key={s} x={place.items[i]![0]} y={place.items[i]![1]}
                fontSize="13" fontWeight="700" fill={s === "Asc" || s === "लग्न" ? "var(--color-rose)" : "var(--color-ink)"}>{s}</text>
            ))}
          </g>
        );
      })}
    </svg>
  );
}
