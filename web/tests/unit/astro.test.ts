import { test } from "node:test";
import assert from "node:assert/strict";
import { tropical, lahiri, chart, nakshatraOf, padaOf, signOf, navamsaOf, SIGN_LORD } from "../../lib/astro/ephem.ts";
import { gunaMilan, manglik } from "../../lib/astro/koota.ts";

const near = (a: number, b: number, tol: number, what: string) =>
  assert.ok(Math.abs(((a - b + 540) % 360) - 180) <= tol, `${what}: ${a.toFixed(3)} vs ${b}`);

test("Sun and Moon match Schlyter's worked example (19 April 1990, 0h UT)", () => {
  const p = tropical(new Date("1990-04-19T00:00:00Z"));
  near(p.sun, 28.6869, 0.01, "Sun");
  near(p.moon, 306.94, 0.05, "Moon");
});

test("new and full moons line up", () => {
  const nm = tropical(new Date("2000-01-06T18:14:00Z"));
  near(nm.moon, nm.sun, 0.3, "new moon 6 Jan 2000");
  const fm = tropical(new Date("2024-01-25T17:54:00Z"));
  near(fm.moon, (fm.sun + 180) % 360, 0.3, "full moon 25 Jan 2024");
});

test("Saturn and Jupiter where the almanac has them", () => {
  // Saturn entered sidereal Aquarius (Kumbha) in January 2023; Jupiter was in sidereal Aries in mid 2023.
  const c = chart(new Date("2023-06-01T06:30:00Z"), 28.61, 77.21, true);
  assert.equal(signOf(c.lon.saturn), 10, "Saturn in Kumbha");
  assert.equal(signOf(c.lon.jupiter), 0, "Jupiter in Mesha");
});

test("Lahiri ayanamsa about 24.19° at the start of 2024", () => {
  near(lahiri(new Date("2024-01-01T00:00:00Z")), 24.19, 0.02, "ayanamsa");
});

test("nakshatra and pada boundaries", () => {
  assert.equal(nakshatraOf(0), 0);
  assert.equal(nakshatraOf(13.34), 1);
  assert.equal(nakshatraOf(359.9), 26);
  assert.equal(padaOf(3.4), 2);
});

test("Guna Milan: the same nakshatra gives 28 with Nadi dosha; totals stay within 0–36", () => {
  const same = gunaMilan(50, 50);
  assert.equal(same.total, 28);
  assert.equal(same.nadiDosha, true);
  for (let b = 0; b < 360; b += 7) for (let g = 0; g < 360; g += 11) {
    const r = gunaMilan(b, g);
    assert.ok(r.total >= 0 && r.total <= 36, `${b}/${g}`);
    assert.equal(r.kootas.reduce((s, k) => s + k.max, 0), 36);
  }
});

test("Bhakoot: 6/8 apart is a dosha; 1/7 apart is not", () => {
  assert.equal(gunaMilan(5, 5 + 150).bhakootDosha, true); // 6th from bride
  assert.equal(gunaMilan(5, 5 + 180).bhakootDosha, false); // 7th
});

test("Manglik: Mars in the 7th from the ascendant", () => {
  assert.equal(manglik(185, 5), true);
  assert.equal(manglik(35, 5), false);
  assert.equal(manglik(35, null), null);
});

test("navamsa: each sign split in nine, counted on from Aries", () => {
  assert.equal(navamsaOf(0), 0); // Aries 0° -> Aries
  assert.equal(navamsaOf(29.9), 8); // Aries end -> Sagittarius
  assert.equal(navamsaOf(30), 9); // Taurus starts at Capricorn
  assert.equal(navamsaOf(120), 0); // Leo starts at Aries (fire signs start at Aries)
  assert.equal(navamsaOf(359.9), 11); // Pisces end -> Pisces
  assert.equal(SIGN_LORD[6], "venus"); // Libra
});

test("free calculator: Indian time to UTC, and the Moon matches the chart's Moon", async () => {
  const { istToUtc, siderealMoon } = await import("../../lib/astro/moon.ts");
  assert.equal(istToUtc("1990-04-19", "05:30").toISOString(), "1990-04-19T00:00:00.000Z");
  assert.equal(istToUtc("1990-04-19", null).toISOString(), "1990-04-19T06:30:00.000Z"); // noon IST
  const utc = istToUtc("1990-04-19", "05:30");
  near(siderealMoon("1990-04-19", "05:30"), chart(utc, 28.61, 77.21, true).lon.moon, 0.0001, "Moon");
});

test("stray formatting from the AI is shown cleanly", async () => {
  const { plain } = await import("../../lib/astro/plain.ts");
  assert.equal(plain("## Your marriage\n**Good time:** 2027\n- Be patient\n* Talk openly"), "Your marriage\nGood time: 2027\n• Be patient\n• Talk openly");
  assert.equal(plain("2 * 3 is not a list"), "2 * 3 is not a list");
});
