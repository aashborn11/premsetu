import "server-only";
import { randomBytes } from "node:crypto";
import { asService, asUser } from "./db";

/**
 * "Ask the family": one private link to a member's shortlist, opened without an account. It shows only what any
 * signed-out visitor may already see of each person (profile_cards), and takes one answer per person per family member.
 */
export const ANSWERS = ["yes", "talk", "no"] as const;
export type Answer = (typeof ANSWERS)[number];
export type FamilyVote = { person_id: string; voter: string; answer: Answer };
export type FamilyPerson = { id: string; name: string; gender: "male" | "female"; age: number; city: string | null; state: string | null; religion: string | null; profession: string | null; answer: Answer | null };

export const TOKEN = /^[A-Za-z0-9_-]{22,64}$/;
/** A name a family member gives themselves: letters of any script, spaces, dots and apostrophes. No digits, so no numbers or links. */
export const VOTER = /^[\p{L}\p{M}][\p{L}\p{M} .']{0,23}$/u;
/** People on one page, and family members per link: plenty for a family, too few to be worth abusing. */
const MAX_PEOPLE = 12, MAX_VOTERS = 12;

export async function myFamilyLink(uid: string): Promise<{ token: string; expires_at: string } | null> {
  const [r] = await asUser(uid, (q) => q<{ token: string; expires_at: string }>(
    `select token, expires_at::text from public.family_links where user_id = auth.uid() and expires_at > now()`));
  return r ?? null;
}

/** The member's link: the one they have, for 30 more days, or a new one. Answers already given stay. */
export async function openFamilyLink(uid: string): Promise<string> {
  const fresh = randomBytes(18).toString("base64url");
  const [r] = await asService((q) => q<{ token: string }>(
    `insert into public.family_links as f (user_id, token) values ($1, $2)
     on conflict (user_id) do update set expires_at = now() + interval '30 days',
       token = case when f.expires_at > now() then f.token else excluded.token end
     returning token`, [uid, fresh]));
  return r!.token;
}

/** Ends the link and forgets the answers. */
export async function endFamilyLink(uid: string): Promise<void> {
  await asService(async (q) => {
    await q(`delete from public.family_links where user_id = $1`, [uid]);
    await q(`delete from public.family_votes where user_id = $1`, [uid]);
  });
}

/** What the family said, newest family member last: { person id → answers }. */
export async function familyVotes(uid: string): Promise<Map<string, FamilyVote[]>> {
  const rows = await asUser(uid, (q) => q<FamilyVote>(
    `select person_id, voter, answer from public.family_votes where user_id = auth.uid() order by at`));
  const out = new Map<string, FamilyVote[]>();
  for (const r of rows) out.set(r.person_id, [...(out.get(r.person_id) ?? []), r]);
  return out;
}

export type FamilyNews = { voter: string; at: string; answers: { id: string; name: string; answer: Answer }[] };

/** "What's new": each family member who answered in the last month, newest first, with what they said about whom. */
export async function familyNews(uid: string): Promise<FamilyNews[]> {
  const rows = await asUser(uid, (q) => q<{ id: string; name: string; voter: string; voter_key: string; answer: Answer; at: string }>(
    `select v.person_id as id, c.first_name as name, v.voter, v.voter_key::text, v.answer, v.at::text
       from public.family_votes v join public.profile_cards c on c.id = v.person_id
      where v.user_id = auth.uid() and v.at > now() - interval '30 days' order by v.at desc limit 60`));
  const by = new Map<string, FamilyNews>();
  for (const r of rows) {
    const one = by.get(r.voter_key) ?? { voter: r.voter, at: r.at, answers: [] };
    one.answers.push({ id: r.id, name: r.name, answer: r.answer });
    by.set(r.voter_key, one);
  }
  return [...by.values()];
}

const PEOPLE = `
  from public.shortlist s join public.profile_cards c on c.id = s.profile_id
 where s.user_id = $1
   and not exists (select 1 from public.blocks b where (b.blocker_id = s.user_id and b.blocked_id = c.id) or (b.blocker_id = c.id and b.blocked_id = s.user_id))`;

/** The page behind a link: whose it is (first name) and the people on it, or null for a link that ended. */
export async function familyPage(token: string, voterKey: string | null): Promise<{ name: string; people: FamilyPerson[] } | null> {
  if (!TOKEN.test(token)) return null;
  return asService(async (q) => {
    const [l] = await q<{ user_id: string; name: string }>(
      `select f.user_id, split_part(btrim(p.full_name), ' ', 1) as name
         from public.family_links f join public.profiles p on p.id = f.user_id where f.token = $1 and f.expires_at > now()`, [token]);
    if (!l) return null;
    const people = await q<FamilyPerson>(
      `select c.id, c.first_name as name, c.gender, c.age, c.city, c.state, c.religion, c.profession,
              (select v.answer from public.family_votes v where v.user_id = s.user_id and v.person_id = c.id and v.voter_key = $2::uuid) as answer
         ${PEOPLE} order by s.created_at desc, c.id limit ${MAX_PEOPLE}`, [l.user_id, voterKey]);
    return { name: l.name, people };
  });
}

/** Saves, changes or (the same answer again) takes back one answer. False when the link ended or the person is not on it. */
export async function castFamilyVote(token: string, person: string, voter: { key: string; name: string }, answer: Answer): Promise<boolean> {
  if (!TOKEN.test(token) || !VOTER.test(voter.name)) return false;
  return asService(async (q) => {
    // Locked, so two phones at once cannot slip past the limit on family members.
    const [l] = await q<{ user_id: string }>(`select user_id from public.family_links where token = $1 and expires_at > now() for update`, [token]);
    if (!l) return false;
    const [on] = await q(`select 1 ${PEOPLE} and c.id = $2`, [l.user_id, person]);
    if (!on) return false;
    const [n] = await q<{ n: number }>(`select count(distinct voter_key)::int as n from public.family_votes where user_id = $1 and voter_key <> $2`, [l.user_id, voter.key]);
    if (n!.n >= MAX_VOTERS) return false;
    const [had] = await q<{ answer: string }>(`select answer from public.family_votes where user_id = $1 and person_id = $2 and voter_key = $3`, [l.user_id, person, voter.key]);
    if (had?.answer === answer) {
      await q(`delete from public.family_votes where user_id = $1 and person_id = $2 and voter_key = $3`, [l.user_id, person, voter.key]);
    } else {
      await q(`insert into public.family_votes (user_id, person_id, voter_key, voter, answer) values ($1, $2, $3, $4, $5)
               on conflict (user_id, person_id, voter_key) do update set answer = excluded.answer, voter = excluded.voter, at = now()`,
        [l.user_id, person, voter.key, voter.name, answer]);
    }
    return true;
  });
}

