// Client-safe: the sidereal Moon for a birth date and (optional) Indian time. Used by the free
// Guna Milan calculator, which runs entirely in the browser and sends nothing anywhere.
import { lahiri, tropical } from "./ephem";

/** A birth moment in UTC from a date (YYYY-MM-DD) and an Indian time (HH:MM), or noon when not known. */
export function istToUtc(date: string, time: string | null): Date {
  const [y, m, d] = date.slice(0, 10).split("-").map(Number) as [number, number, number];
  const [hh, mm] = (time || "12:00").split(":").map(Number) as [number, number];
  return new Date(Date.UTC(y, m - 1, d, hh, mm) - 330 * 60000);
}

/** Sidereal (Lahiri) Moon longitude in degrees. */
export function siderealMoon(date: string, time: string | null): number {
  const utc = istToUtc(date, time);
  return (((tropical(utc).moon - lahiri(utc)) % 360) + 360) % 360;
}
