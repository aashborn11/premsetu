export type AgeWindow = { a: number; b: number };

const clamp = (n: number, lo: number) => Math.min(80, Math.max(lo, Math.round(n)));

/**
 * Where a search starts for someone who has not said which ages they want: a few years around their own, the way families
 * here usually look (a groom's list reaches further down, a bride's further up). Only a start: it shows as a filter that
 * can be taken off, and a saved preference always wins.
 */
export function ageWindow(me: { age: number; gender: string; seeking: string | null }): AgeWindow {
  const floor = me.seeking === "male" ? 21 : 18;
  const [down, up] = me.gender === me.seeking ? [5, 5] : me.gender === "male" ? [7, 2] : [2, 8];
  const b = clamp(me.age + up, floor + 4);
  return { a: Math.min(clamp(me.age - down, floor), b - 4), b };
}
