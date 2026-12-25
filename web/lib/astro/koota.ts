/**
 * Guna Milan (Ashtakoota): the eight traditional checks between the bride's and the groom's Moon,
 * 36 points in all. Pure tables and arithmetic, the way a pandit's table book does it.
 * Inputs are sidereal Moon longitudes (degrees).
 */
import { nakshatraOf, signOf } from "./ephem";

export type Koota = { key: "varna" | "vashya" | "tara" | "yoni" | "maitri" | "gana" | "bhakoot" | "nadi"; got: number; max: number };
export type GunaResult = { total: number; kootas: Koota[]; nadiDosha: boolean; bhakootDosha: boolean };

// Varna by Moon sign: 4 Brahmin (water), 3 Kshatriya (fire), 2 Vaishya (earth), 1 Shudra (air).
const VARNA = [3, 2, 1, 4, 3, 2, 1, 4, 3, 2, 1, 4];

// Vashya groups: 0 quadruped, 1 human, 2 water, 3 wild (Leo), 4 insect (Scorpio).
function vashya(lon: number): number {
  const s = signOf(lon), inSign = lon % 30;
  switch (s) {
    case 0: case 1: return 0;
    case 2: case 5: case 6: case 10: return 1;
    case 3: case 11: return 2;
    case 4: return 3;
    case 7: return 4;
    case 8: return inSign < 15 ? 1 : 0; // Sagittarius: first half human, second half quadruped
    default: return inSign < 15 ? 0 : 2; // Capricorn: first half quadruped, second half water
  }
}
const VASHYA = [
  [2, 1, 1, 0.5, 1],
  [1, 2, 0.5, 0, 1],
  [1, 0.5, 2, 1, 1],
  [0.5, 0, 1, 2, 0],
  [1, 1, 1, 0, 2],
];

// Yoni animal by nakshatra: 0 horse, 1 elephant, 2 sheep, 3 serpent, 4 dog, 5 cat, 6 rat, 7 cow,
// 8 buffalo, 9 tiger, 10 deer, 11 monkey, 12 mongoose, 13 lion.
export const YONI_OF = [0, 1, 2, 3, 3, 4, 5, 2, 5, 6, 6, 7, 8, 9, 8, 9, 10, 10, 4, 11, 12, 11, 13, 0, 13, 7, 1];
const YONI = [
  [4, 2, 2, 3, 2, 2, 2, 1, 0, 1, 3, 3, 2, 1],
  [2, 4, 3, 3, 2, 2, 2, 2, 3, 1, 2, 3, 2, 0],
  [2, 3, 4, 2, 1, 2, 1, 3, 3, 1, 2, 0, 3, 1],
  [3, 3, 2, 4, 2, 1, 1, 1, 1, 2, 2, 2, 0, 2],
  [2, 2, 1, 2, 4, 2, 1, 2, 2, 1, 0, 2, 1, 1],
  [2, 2, 2, 1, 2, 4, 0, 2, 2, 1, 3, 3, 2, 1],
  [2, 2, 1, 1, 1, 0, 4, 2, 2, 2, 2, 2, 1, 2],
  [1, 2, 3, 1, 2, 2, 2, 4, 3, 0, 3, 2, 2, 1],
  [0, 3, 3, 1, 2, 2, 2, 3, 4, 1, 2, 2, 2, 1],
  [1, 1, 1, 2, 1, 1, 2, 0, 1, 4, 1, 1, 2, 1],
  [3, 2, 2, 2, 0, 3, 2, 3, 2, 1, 4, 2, 2, 1],
  [3, 3, 0, 2, 2, 3, 2, 2, 2, 1, 2, 4, 3, 2],
  [2, 2, 3, 0, 1, 2, 1, 2, 2, 2, 2, 3, 4, 2],
  [1, 0, 1, 2, 1, 1, 2, 1, 1, 1, 1, 2, 2, 4],
];

// Sign lords: 0 Sun, 1 Moon, 2 Mars, 3 Mercury, 4 Jupiter, 5 Venus, 6 Saturn.
export const LORD = [2, 5, 3, 1, 0, 3, 5, 2, 4, 6, 6, 4];
// Natural relationship of planet (row) towards planet (column): 1 friend, 0 neutral, -1 enemy.
const REL = [
  [1, 1, 1, 0, 1, -1, -1],
  [1, 1, 0, 1, 0, 0, 0],
  [1, 1, 1, -1, 1, 0, 0],
  [1, -1, 0, 1, 0, 1, 0],
  [1, 1, 1, -1, 1, -1, 0],
  [-1, -1, 0, 1, 0, 1, 1],
  [-1, -1, -1, 1, 0, 1, 1],
];
function maitri(a: number, b: number): number {
  if (a === b) return 5;
  const x = REL[a]![b]!, y = REL[b]![a]!;
  const pair = [x, y].sort().join(",");
  return ({ "1,1": 5, "0,1": 4, "0,0": 3, "-1,1": 1, "-1,0": 0.5, "-1,-1": 0 } as Record<string, number>)[pair] ?? 0;
}

// Gana by nakshatra: 0 Deva, 1 Manushya, 2 Rakshasa.
export const GANA_OF = [0, 1, 2, 1, 0, 1, 0, 0, 2, 2, 1, 1, 0, 2, 0, 2, 0, 2, 2, 1, 1, 0, 2, 2, 1, 1, 0];
const GANA = [
  [6, 6, 1],
  [5, 6, 0],
  [1, 0, 6],
];

// Nadi by nakshatra: 0 Adi, 1 Madhya, 2 Antya (repeats every six).
export const nadiOf = (n: number) => [0, 1, 2, 2, 1, 0][n % 6]!;

function tara(from: number, to: number): boolean {
  const count = ((to - from + 27) % 27) + 1;
  const r = count % 9;
  return !(r === 3 || r === 5 || r === 7);
}

/** All eight kootas for a bride and a groom (sidereal Moon longitudes). */
export function gunaMilan(brideMoon: number, groomMoon: number): GunaResult {
  const bn = nakshatraOf(brideMoon), gn = nakshatraOf(groomMoon);
  const bs = signOf(brideMoon), gs = signOf(groomMoon);
  const fromBride = ((gs - bs + 12) % 12) + 1;
  const fromGroom = ((bs - gs + 12) % 12) + 1;
  const badPair = [[2, 12], [12, 2], [5, 9], [9, 5], [6, 8], [8, 6]].some(([a, b]) => a === fromBride && b === fromGroom);
  const kootas: Koota[] = [
    { key: "varna", max: 1, got: VARNA[gs]! >= VARNA[bs]! ? 1 : 0 },
    { key: "vashya", max: 2, got: VASHYA[vashya(groomMoon)]![vashya(brideMoon)]! },
    { key: "tara", max: 3, got: (tara(bn, gn) ? 1.5 : 0) + (tara(gn, bn) ? 1.5 : 0) },
    { key: "yoni", max: 4, got: YONI[YONI_OF[gn]!]![YONI_OF[bn]!]! },
    { key: "maitri", max: 5, got: maitri(LORD[gs]!, LORD[bs]!) },
    { key: "gana", max: 6, got: GANA[GANA_OF[gn]!]![GANA_OF[bn]!]! },
    { key: "bhakoot", max: 7, got: badPair ? 0 : 7 },
    { key: "nadi", max: 8, got: nadiOf(bn) === nadiOf(gn) ? 0 : 8 },
  ];
  return {
    total: kootas.reduce((s, k) => s + k.got, 0),
    kootas,
    nadiDosha: nadiOf(bn) === nadiOf(gn),
    bhakootDosha: badPair,
  };
}

/** Mangal dosha: Mars in the 1st, 4th, 7th, 8th or 12th house, counted from the ascendant and from the Moon. */
export type Mangal = "no" | "mild" | "yes";
/** One answer per person, the same everywhere on the site: "yes" when both ways of checking find it (or the Moon does and
 *  there is no birth time to check the other way), "mild" when only one does, "no" when neither does. */
export const mangalOf = (k: { manglikMoon: boolean; manglikLagna: boolean | null }): Mangal =>
  k.manglikLagna === null ? (k.manglikMoon ? "yes" : "no") : k.manglikMoon && k.manglikLagna ? "yes" : k.manglikMoon || k.manglikLagna ? "mild" : "no";

export function manglik(mars: number, ref: number | null): boolean | null {
  if (ref === null) return null;
  const house = ((signOf(mars) - signOf(ref) + 12) % 12) + 1;
  return [1, 4, 7, 8, 12].includes(house);
}
