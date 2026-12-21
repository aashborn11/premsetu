/**
 * Planet positions for a kundali, worked out in code (no service, no AI).
 * Method: Paul Schlyter, "How to compute planetary positions" (orbital elements with the main
 * perturbations of the Moon, Jupiter and Saturn): about 1–2 arc-minutes for the Sun and planets
 * and a few arc-minutes for the Moon, which is plenty for signs, nakshatras and padas.
 * Sidereal (Vedic) longitudes use the Lahiri ayanamsa.
 */

const RAD = Math.PI / 180;
const norm = (x: number) => ((x % 360) + 360) % 360;
const sin = (d: number) => Math.sin(d * RAD);
const cos = (d: number) => Math.cos(d * RAD);
const atan2d = (y: number, x: number) => norm(Math.atan2(y, x) / RAD);

export type Body = "sun" | "moon" | "mars" | "mercury" | "jupiter" | "venus" | "saturn" | "rahu" | "ketu";
export const BODIES: Body[] = ["sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn", "rahu", "ketu"];

/** Days since 2000 Jan 0.0 UT (Schlyter's day number). */
export function dayNumber(utc: Date): number {
  return utc.getTime() / 86400000 + 2440587.5 - 2451543.5;
}

type Elements = { N: number; i: number; w: number; a: number; e: number; M: number };

function elements(body: Exclude<Body, "rahu" | "ketu">, d: number): Elements {
  switch (body) {
    case "sun": return { N: 0, i: 0, w: 282.9404 + 4.70935e-5 * d, a: 1, e: 0.016709 - 1.151e-9 * d, M: 356.047 + 0.9856002585 * d };
    case "moon": return { N: 125.1228 - 0.0529538083 * d, i: 5.1454, w: 318.0634 + 0.1643573223 * d, a: 60.2666, e: 0.0549, M: 115.3654 + 13.0649929509 * d };
    case "mercury": return { N: 48.3313 + 3.24587e-5 * d, i: 7.0047 + 5.0e-8 * d, w: 29.1241 + 1.01444e-5 * d, a: 0.387098, e: 0.205635 + 5.59e-10 * d, M: 168.6562 + 4.0923344368 * d };
    case "venus": return { N: 76.6799 + 2.4659e-5 * d, i: 3.3946 + 2.75e-8 * d, w: 54.891 + 1.38374e-5 * d, a: 0.72333, e: 0.006773 - 1.302e-9 * d, M: 48.0052 + 1.6021302244 * d };
    case "mars": return { N: 49.5574 + 2.11081e-5 * d, i: 1.8497 - 1.78e-8 * d, w: 286.5016 + 2.92961e-5 * d, a: 1.523688, e: 0.093405 + 2.516e-9 * d, M: 18.6021 + 0.5240207766 * d };
    case "jupiter": return { N: 100.4542 + 2.76854e-5 * d, i: 1.303 - 1.557e-7 * d, w: 273.8777 + 1.64505e-5 * d, a: 5.20256, e: 0.048498 + 4.469e-9 * d, M: 19.895 + 0.0830853001 * d };
    case "saturn": return { N: 113.6634 + 2.3898e-5 * d, i: 2.4886 - 1.081e-7 * d, w: 339.3939 + 2.97661e-5 * d, a: 9.55475, e: 0.055546 - 9.499e-9 * d, M: 316.967 + 0.0334442282 * d };
  }
}

/** Heliocentric (or, for the Moon, geocentric) ecliptic rectangular coordinates. */
function orbitXYZ(el: Elements) {
  const M = norm(el.M);
  let E = M + (180 / Math.PI) * el.e * sin(M) * (1 + el.e * cos(M));
  for (let k = 0; k < 8; k++) {
    const dE = (E - (180 / Math.PI) * el.e * sin(E) - M) / (1 - el.e * cos(E));
    E -= dE;
    if (Math.abs(dE) < 1e-7) break;
  }
  const xv = el.a * (cos(E) - el.e);
  const yv = el.a * Math.sqrt(1 - el.e * el.e) * sin(E);
  const v = atan2d(yv, xv);
  const r = Math.hypot(xv, yv);
  const N = norm(el.N), w = norm(el.w), i = el.i;
  const x = r * (cos(N) * cos(v + w) - sin(N) * sin(v + w) * cos(i));
  const y = r * (sin(N) * cos(v + w) + cos(N) * sin(v + w) * cos(i));
  const z = r * sin(v + w) * sin(i);
  return { x, y, z, r, v };
}

/** Tropical geocentric ecliptic longitudes, in degrees. */
export function tropical(utc: Date): Record<Body, number> {
  const d = dayNumber(utc);
  const sunEl = elements("sun", d);
  const sun = orbitXYZ(sunEl);
  const sunLon = norm(sun.v + sunEl.w);
  const xs = sun.r * cos(sunLon), ys = sun.r * sin(sunLon);

  // Moon, with the main perturbations.
  const mEl = elements("moon", d);
  const m = orbitXYZ(mEl);
  let moonLon = atan2d(m.y, m.x);
  const Ms = norm(sunEl.M), Mm = norm(mEl.M), Nm = norm(mEl.N);
  const ws = norm(sunEl.w), wm = norm(mEl.w);
  const Ls = norm(Ms + ws), Lm = norm(Mm + wm + Nm);
  const D = Lm - Ls, F = Lm - Nm;
  moonLon += -1.274 * sin(Mm - 2 * D) + 0.658 * sin(2 * D) - 0.186 * sin(Ms) - 0.059 * sin(2 * Mm - 2 * D)
    - 0.057 * sin(Mm - 2 * D + Ms) + 0.053 * sin(Mm + 2 * D) + 0.046 * sin(2 * D - Ms) + 0.041 * sin(Mm - Ms)
    - 0.035 * sin(D) - 0.031 * sin(Mm + Ms) - 0.015 * sin(2 * F - 2 * D) + 0.011 * sin(Mm - 4 * D);

  const geo = (body: "mercury" | "venus" | "mars" | "jupiter" | "saturn") => {
    const p = orbitXYZ(elements(body, d));
    let lon = atan2d(p.y, p.x);
    if (body === "jupiter" || body === "saturn") {
      const Mj = norm(elements("jupiter", d).M), Mn = norm(elements("saturn", d).M);
      if (body === "jupiter") {
        lon += -0.332 * sin(2 * Mj - 5 * Mn - 67.6) - 0.056 * sin(2 * Mj - 2 * Mn + 21) + 0.042 * sin(3 * Mj - 5 * Mn + 21)
          - 0.036 * sin(Mj - 2 * Mn) + 0.022 * cos(Mj - Mn) + 0.023 * sin(2 * Mj - 3 * Mn + 52) - 0.016 * sin(Mj - 5 * Mn - 69);
      } else {
        lon += 0.812 * sin(2 * Mj - 5 * Mn - 67.6) - 0.229 * cos(2 * Mj - 4 * Mn - 2) + 0.119 * sin(Mj - 2 * Mn - 3)
          + 0.046 * sin(2 * Mj - 6 * Mn - 69) + 0.014 * sin(Mj - 3 * Mn + 32);
      }
    }
    const rr = Math.hypot(p.x, p.y);
    const xh = rr * cos(lon), yh = rr * sin(lon);
    return atan2d(yh + ys, xh + xs);
  };

  const rahu = norm(Nm); // mean ascending node of the Moon
  return {
    sun: sunLon, moon: norm(moonLon), mercury: geo("mercury"), venus: geo("venus"), mars: geo("mars"),
    jupiter: geo("jupiter"), saturn: geo("saturn"), rahu, ketu: norm(rahu + 180),
  };
}

/** Lahiri (Chitrapaksha) ayanamsa in degrees: 23°51'11" at J2000, growing about 50.29" a year. */
export function lahiri(utc: Date): number {
  const years = (utc.getTime() - Date.UTC(2000, 0, 1, 12)) / (365.25 * 86400000);
  return 23.853056 + (50.2888 / 3600) * years;
}

/** Rising sign degree (tropical) for a place and moment. */
export function ascendantTropical(utc: Date, latDeg: number, lonDeg: number): number {
  const d = dayNumber(utc);
  const jd = d + 2451543.5;
  const T = (jd - 2451545.0) / 36525;
  const gmst = norm(280.46061837 + 360.98564736629 * (jd - 2451545.0) + 0.000387933 * T * T);
  const ramc = norm(gmst + lonDeg);
  const eps = 23.4393 - 3.563e-7 * d;
  const asc = Math.atan2(cos(ramc), -(sin(ramc) * cos(eps) + Math.tan(latDeg * RAD) * sin(eps))) / RAD;
  return norm(asc);
}

export type Chart = {
  /** Sidereal longitudes, 0–360. */
  lon: Record<Body, number>;
  /** Sidereal ascendant, or null when the birth time is not known. */
  asc: number | null;
};

/** The whole chart: sidereal planets and (with a birth time) the ascendant. */
export function chart(utc: Date, lat: number, lon: number, timeKnown: boolean): Chart {
  const ay = lahiri(utc);
  const tr = tropical(utc);
  const sid = Object.fromEntries(BODIES.map((b) => [b, norm(tr[b] - ay)])) as Record<Body, number>;
  return { lon: sid, asc: timeKnown ? norm(ascendantTropical(utc, lat, lon) - ay) : null };
}

export const signOf = (lon: number) => Math.floor(norm(lon) / 30);
export const nakshatraOf = (lon: number) => Math.floor(norm(lon) / (360 / 27));
export const padaOf = (lon: number) => Math.floor((norm(lon) % (360 / 27)) / (360 / 108)) + 1;

/** Navamsa (D9) sign of a sidereal longitude: each sign split in nine, counted on from Aries. */
export function navamsaOf(lon: number): number {
  return Math.floor((((lon % 360) + 360) % 360) / (30 / 9)) % 12;
}

/** The planet that rules each sign (traditional rulers), Aries first. */
export const SIGN_LORD: Body[] = ["mars", "venus", "mercury", "moon", "sun", "mercury", "venus", "mars", "jupiter", "saturn", "saturn", "jupiter"];
