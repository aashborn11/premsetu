import "server-only";
import { cache } from "react";
import { asService, asUser } from "../db";
import { chart, nakshatraOf, padaOf, signOf, type Chart } from "./ephem";
import { gunaMilan, mangalOf, manglik, type GunaResult, type Mangal } from "./koota";
import { cityById, type City } from "./cities";

export type Birth = { time: string | null; place: string };

export type Kundali = {
  chart: Chart;
  city: City;
  timeKnown: boolean;
  moonSign: number;
  sunSign: number;
  lagna: number | null;
  nakshatra: number;
  pada: number;
  /** Mangal dosha from the ascendant (null without a birth time) and from the Moon. */
  manglikLagna: boolean | null;
  manglikMoon: boolean;
};

/** Birth moment in UTC from a date (YYYY-MM-DD), a local time (HH:MM, Indian time) or noon when unknown. */
export function birthUtc(dob: string, time: string | null): Date {
  const [y, m, d] = dob.slice(0, 10).split("-").map(Number) as [number, number, number];
  const [hh, mm] = (time ?? "12:00").split(":").map(Number) as [number, number];
  return new Date(Date.UTC(y, m - 1, d, hh, mm) - 330 * 60000);
}

export function kundaliFor(dob: string, birth: Birth): Kundali | null {
  const city = cityById(birth.place);
  if (!city) return null;
  const timeKnown = !!birth.time;
  const c = chart(birthUtc(dob, birth.time), city.lat, city.lon, timeKnown);
  return {
    chart: c, city, timeKnown,
    moonSign: signOf(c.lon.moon), sunSign: signOf(c.lon.sun), lagna: c.asc === null ? null : signOf(c.asc),
    nakshatra: nakshatraOf(c.lon.moon), pada: padaOf(c.lon.moon),
    manglikLagna: manglik(c.lon.mars, c.asc), manglikMoon: !!manglik(c.lon.mars, c.lon.moon),
  };
}

/** Your own birth details (read as you: the database lets only you see them). */
export async function myBirth(uid: string): Promise<(Birth & { dob: string; gender: "male" | "female" }) | null> {
  const [r] = await asUser(uid, (q) => q<{ time: string | null; place: string | null; dob: string; gender: "male" | "female" }>(
    `select to_char(b.birth_time, 'HH24:MI') as time, b.birth_place as place, public.dob_of(p.id)::text as dob, p.gender
       from public.profiles p left join public.birth_details b on b.user_id = p.id where p.id = auth.uid()`));
  if (!r) return null;
  return { time: r.time, place: r.place ?? "", dob: r.dob, gender: r.gender };
}

export async function saveMyBirth(uid: string, b: Birth) {
  await asUser(uid, (q) => q(
    `insert into public.birth_details (user_id, birth_time, birth_place) values (auth.uid(), $1::time, $2)
     on conflict (user_id) do update set birth_time = excluded.birth_time, birth_place = excluded.birth_place, updated_at = now()`,
    [b.time, b.place]));
}

/** What you may learn about the other person: their Moon sign, nakshatra and Mangal dosha (no, mild or yes). Nothing else. */
export type Their = { moonSign: number; nakshatra: number; mangal: Mangal };
export type MatchResult = GunaResult & { me: Kundali; them: Their; brideIsMe: boolean };

/**
 * Guna Milan between you and someone else. Only for members, and only with a profile the database
 * already lets you see in full (checked as you). Their birth details are read by the server and
 * never sent to the browser: you get the scores, their Moon sign and nakshatra, nothing more.
 */
// Asked twice on a profile page (the Guna Milan card and the note openers): worked out once per request.
export const matchWith = cache(matchWithUncached);
async function matchWithUncached(uid: string, otherId: string): Promise<MatchResult | "no_access" | "mine_missing" | "theirs_missing"> {
  const visible = await asUser(uid, (q) => q<{ ok: boolean }>(
    `select public.is_member() and exists (select 1 from public.profiles where id = $1 and status = 'approved' and id <> auth.uid()) as ok`, [otherId]));
  if (!visible[0]?.ok) return "no_access";
  const mine = await myBirth(uid);
  if (!mine?.place) return "mine_missing";
  const [them] = await asService((q) => q<{ time: string | null; place: string; dob: string; gender: "male" | "female" }>(
    `select to_char(b.birth_time, 'HH24:MI') as time, b.birth_place as place, p.date_of_birth::text as dob, p.gender
       from public.profiles p join public.birth_details b on b.user_id = p.id where p.id = $1`, [otherId]));
  if (!them) return "theirs_missing";
  const a = kundaliFor(mine.dob, mine), b = kundaliFor(them.dob, them);
  if (!a || !b) return "theirs_missing";
  const brideIsMe = mine.gender === "female";
  const g = brideIsMe ? gunaMilan(a.chart.lon.moon, b.chart.lon.moon) : gunaMilan(b.chart.lon.moon, a.chart.lon.moon);
  return { ...g, me: a, them: { moonSign: b.moonSign, nakshatra: b.nakshatra, mangal: mangalOf(b) }, brideIsMe };
}

/**
 * Guna Milan totals for a list of cards the viewer is already shown (browse). Members only;
 * the caller passes ids from its own access-checked list. Returns only a number per person,
 * never their birth details. People without birth details are left out.
 */
export async function gunaScores(uid: string, ids: string[], max = 60): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  if (!ids.length) return out;
  const mine = await myBirth(uid);
  if (!mine?.place) return out;
  const a = kundaliFor(mine.dob, mine);
  if (!a) return out;
  const rows = await asService((q) => q<{ id: string; time: string | null; place: string; dob: string }>(
    `select p.id, to_char(b.birth_time, 'HH24:MI') as time, b.birth_place as place, p.date_of_birth::text as dob
       from public.profiles p join public.birth_details b on b.user_id = p.id
      where p.id = any($1::uuid[]) and p.status = 'approved' and p.id <> $2`, [ids.slice(0, max), uid]));
  for (const r of rows) {
    const b = kundaliFor(r.dob, r);
    if (!b) continue;
    const g = mine.gender === "female" ? gunaMilan(a.chart.lon.moon, b.chart.lon.moon) : gunaMilan(b.chart.lon.moon, a.chart.lon.moon);
    out.set(r.id, g.total);
  }
  return out;
}
