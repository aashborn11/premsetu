import { nakshatraOf } from "./ephem";
import type { Body } from "./ephem";

/** Vimshottari dasha: the 120-year cycle of planetary periods, starting from the Moon's nakshatra at birth. */
const ORDER: [Body, number][] = [["ketu", 7], ["venus", 20], ["sun", 6], ["moon", 10], ["mars", 7], ["rahu", 18], ["jupiter", 16], ["saturn", 19], ["mercury", 17]];
const YEAR = 365.25 * 86400000;

export type Period = { lord: Body; from: Date; to: Date };

/** Main periods (mahadasha) from birth for 120 years. */
export function mahadashas(birth: Date, moonLon: number): Period[] {
  const span = 360 / 27;
  const n = nakshatraOf(moonLon);
  const done = (moonLon % span) / span;
  const start = n % 9;
  const out: Period[] = [];
  let t = birth.getTime() - done * ORDER[start]![1] * YEAR; // the first period began before birth
  for (let i = 0; i < 9; i++) {
    const [lord, years] = ORDER[(start + i) % 9]!;
    const end = t + years * YEAR;
    out.push({ lord, from: new Date(Math.max(t, birth.getTime())), to: new Date(end) });
    t = end;
  }
  return out;
}

/** Sub-periods (antardasha) inside one main period. */
export function antardashas(p: Period, fullStart: number): Period[] {
  const i0 = ORDER.findIndex(([b]) => b === p.lord);
  const total = ORDER[i0]![1];
  const out: Period[] = [];
  let t = fullStart;
  for (let i = 0; i < 9; i++) {
    const [lord, years] = ORDER[(i0 + i) % 9]!;
    const len = (total * years / 120) * YEAR;
    out.push({ lord, from: new Date(t), to: new Date(t + len) });
    t += len;
  }
  return out;
}

/** The main and sub period running on a date. */
export function runningDasha(birth: Date, moonLon: number, on: Date): { maha: Period; antar: Period; next: Period[] } | null {
  const mds = mahadashas(birth, moonLon);
  const i = mds.findIndex((p) => on >= p.from && on < p.to);
  if (i < 0) return null;
  const maha = mds[i]!;
  const years = ORDER.find(([b]) => b === maha.lord)![1];
  const fullStart = maha.to.getTime() - years * YEAR;
  const ads = antardashas(maha, fullStart);
  const j = ads.findIndex((p) => on >= p.from && on < p.to);
  return { maha, antar: ads[Math.max(0, j)]!, next: ads.slice(j + 1, j + 4) };
}
