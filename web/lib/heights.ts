// Heights the way families say them. The database keeps centimetres; nobody at home knows theirs.
export const HEIGHTS_IN = Array.from({ length: 84 - 52 + 1 }, (_, i) => 52 + i); // 4 ft 4 in to 7 ft
export const inToCm = (inches: number) => Math.round(inches * 2.54);
export const cmToIn = (cm: number) => Math.round(cm / 2.54);

/** Options for a height list. A height saved to the centimetre keeps its own value in place of the nearest inch. */
export function heightOptions(saved?: string | number | null): { cm: number; ft: number; in: number }[] {
  const own = Number(saved) || 0;
  const near = own ? cmToIn(own) : 0;
  const list = !own || HEIGHTS_IN.includes(near) ? HEIGHTS_IN : [...HEIGHTS_IN, near].sort((a, b) => a - b);
  return list.map((i) => ({ cm: i === near ? own : inToCm(i), ft: Math.floor(i / 12), in: i % 12 }));
}
