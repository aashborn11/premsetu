import "server-only";
import type { ReviewReason, ReviewReply } from "./review";
import type { ReviewNews } from "./mail-text";
import { demoSavedCopy } from "./demo-shortlist";
import { asService, asUser, type Q } from "./db";
import type { Prompt } from "./fields";
import type { Common } from "./common";
import { rankSuggestions } from "./rank";

// All reads and writes go through here. Each one runs as the signed-in user, so
// the database's row-level security decides what comes back. Only payment
// completion and the sign-up bootstrap use asService, after their own checks (and the order of suggestions, the names in myBlocks and awayPeople, see below).

export type Gender = "male" | "female";
export type Status = "draft" | "pending_review" | "approved" | "hidden";

export type Viewer = {
  id: string;
  email: string;
  hasProfile: boolean;
  isMember: boolean;
  isAdmin: boolean;
  seeking: Gender | null;
  status: Status | null;
  firstName: string | null;
  /** Their own main photo's address (through /api/photo), or null when they have none. */
  photo: string | null;
  /** Paid the registration fee (or joined before it existed). */
  isRegistered: boolean;
  /** Current plan and when it ends; null for no plan or membership from before plans. */
  plan: "silver" | "gold" | "setu_sathi" | null;
  planUntil: string | null;
  /** Their own PremSetu ID number (null without a profile). Marked faintly on photos they open. */
  ref: number | null;
};

export type Profile = {
  id: string;
  /** Short PremSetu ID number (shown as PS10234); given by the database. */
  ref: number;
  full_name: string;
  gender: Gender;
  seeking: Gender;
  date_of_birth: string;
  age: number;
  religion: string | null;
  community: string | null;
  mother_tongue: string | null;
  city: string | null;
  state: string | null;
  education: string | null;
  profession: string | null;
  annual_income_lakh: number | null;
  height_cm: number | null;
  marital_status: string;
  diet: string | null;
  family_type: string | null;
  father_work: string | null;
  mother_work: string | null;
  brothers: number | null;
  sisters: number | null;
  manglik: string | null;
  smokes: string | null;
  drinks: string | null;
  /** Would move city after marriage: yes, maybe or no. */
  moves: string | null;
  about: string | null;
  /** Up to 3 answers to fixed questions; checked by the DB (`prompts_ok`). */
  prompts: Prompt[];
  photo_path: string | null;
  /** Who may see the photo: all members, or only people this person has matched with. */
  photo_visibility: "members" | "matches";
  /** Whether the person reading this may see the photo (photo rule only; null photo is separate). */
  photo_ok: boolean;
  active_days: number | null;
  managed_by: string;
  status: Status;
  is_member: boolean;
  member_since: string | null;
  updated_at: string;
};

export type Card = {
  id: string;
  /** Short PremSetu ID number, where the query asked for it. */
  ref?: number;
  name: string;
  age: number;
  city: string | null;
  state: string | null;
  religion: string | null;
  profession: string | null;
  education?: string | null;
  height_cm?: number | null;
  gender?: Gender;
  /** A photo exists (public fact). */
  has_photo: boolean;
  /** This viewer may load it: only ever true for members the photo rule allows. */
  photo_shown?: boolean;
  /** The person shows their photo only to matches. */
  photo_for_matches?: boolean;
  /** Days since last active (0–14), members only; null when older or unknown. */
  active_days?: number | null;
  /** Their first prompt answer: member lists only (read from profiles under RLS, never from profile_cards). */
  quote?: Prompt | null;
  /** The viewer's own interest with this person, if any (Browse and the shortlist). */
  rel?: "sent" | "received" | "matched" | null;
  /** Their pending interest to the viewer, so a card can answer it in one tap (Browse and the shortlist). */
  rcv_id?: string | null;
  /** The team has done all four checks (ID, address, photo, family call): the tick by the name. */
  checked?: boolean;
  /** On Gold or Setu Sathi: shown first, with a small mark. */
  featured?: boolean;
  /** What the viewer shares with them (suggestions only). */
  common?: Common[];
  /** The viewer has opened their profile before (Browse and suggestions, for people who let their visits be noted). */
  opened?: boolean;
};

// Every column but date_of_birth, which members may not read (see migration 20261231000010): age comes from
// age_of(), and the exact date from dob_of(), which answers only for yourself (empty for anyone else).
const PLAIN_COLS = `p.id, p.full_name, p.gender, p.seeking, p.religion, p.community, p.mother_tongue, p.city, p.state, p.education, p.profession, p.annual_income_lakh, p.height_cm, p.marital_status, p.diet, p.family_type, p.father_work, p.mother_work, p.brothers, p.sisters, p.manglik, p.smokes, p.drinks, p.moves, p.about, p.photo_path, p.status, p.updated_at, p.managed_by, p.photo_visibility, p.prompts, p.ref,
  coalesce((public.profile_meta(p.id) ->> 'is_member')::boolean, false) as is_member,
  public.profile_meta(p.id) ->> 'member_since' as member_since,
  public.profile_meta(p.id) ->> 'consent_at' as consent_at,
  public.profile_meta(p.id) ->> 'created_at' as created_at`;
const PROFILE_COLS = `${PLAIN_COLS},
  public.age_of(p.id) as age, coalesce(public.dob_of(p.id)::text, '') as date_of_birth,
  public.photo_visible(p.id) as photo_ok, public.active_days(p.id) as active_days`;

// On the team's list. It only opens the way to the second sign-in step: what the team may see or do is decided by the
// database's is_admin(), which wants that step too, and by requireAdmin().
const LISTED = "exists (select 1 from public.admin_users t where t.user_id = auth.uid())";

export async function getViewer(user: { id: string; email: string }): Promise<Viewer> {
  return asUser(user.id, async (q) => {
    const [row] = await q<{ is_member: boolean; seeking: Gender; status: Status; full_name: string; admin: boolean; photo_path: string | null; updated_at: Date | string;
      registered: boolean; plan: Viewer["plan"]; plan_until: string | null; ref: number }>(
      `select public.is_member() as is_member, p.ref, p.seeking, p.status, p.full_name, p.photo_path, p.updated_at, ${LISTED} as admin,
              public.is_registered() as registered,
              case when m.plan_until > now() then m.plan end as plan,
              case when m.plan_until > now() then m.plan_until::text end as plan_until
         from public.profiles p left join public.memberships m on m.user_id = p.id where p.id = auth.uid()`,
    );
    const [adm] = row ? [{ admin: row.admin }] : await q<{ admin: boolean }>(`select ${LISTED} as admin`);
    if (row) await q("select public.touch_active()"); // date only, at most one write a day
    return {
      id: user.id,
      email: user.email,
      hasProfile: !!row,
      isMember: row?.is_member ?? false,
      isAdmin: adm?.admin ?? false,
      seeking: row?.seeking ?? null,
      status: row?.status ?? null,
      firstName: row ? row.full_name.split(" ")[0]! : null,
      photo: row?.photo_path ? `/api/photo/${user.id}?v=${new Date(row.updated_at).getTime() || 0}` : null,
      isRegistered: row?.registered ?? false,
      plan: row?.plan ?? null,
      planUntil: row?.plan_until ?? null,
      ref: row?.ref ?? null,
    };
  });
}

// ── Own profile ─────────────────────────────────────────────────────────────
export async function getMyProfile(uid: string): Promise<(Profile & { phone: string | null }) | null> {
  return asUser(uid, async (q) => {
    const [p] = await q<Profile & { phone: string | null }>(
      `select ${PROFILE_COLS}, c.phone from public.profiles p
         left join public.profile_contacts c on c.id = p.id where p.id = auth.uid()`,
    );
    return p ?? null;
  });
}

/** Called right after sign-up. The data was validated by registerSchema. */
export async function createProfile(
  uid: string,
  d: { fullName: string; gender: Gender; seeking: Gender; dateOfBirth: string; phone: string; managedBy: string },
) {
  await asService(async (q) => {
    // Signing up again before confirming the email gives the same account back (Supabase only sends the link again), so the
    // profile may be there already. The first details stay: nobody has proved yet that this email is theirs.
    const [made] = await q(
      `insert into public.profiles (id, full_name, gender, seeking, date_of_birth, managed_by, status, is_member, consent_at)
       values ($1, $2, $3, $4, $5, $6, 'draft', false, now()) on conflict (id) do nothing returning id`,
      [uid, d.fullName, d.gender, d.seeking, d.dateOfBirth, d.managedBy],
    );
    if (!made) return;
    await q(`insert into public.profile_contacts (id, phone) values ($1, $2)`, [uid, d.phone]);
    await q(`insert into public.audit_log (actor_id, action, target_id) values ($1, 'account.created', $1)`, [uid]);
  });
}

export type ProfileInput = {
  fullName: string;
  religion: string | null;
  community?: string | null;
  motherTongue?: string | null;
  city?: string | null;
  state: string | null;
  education?: string | null;
  profession?: string | null;
  annualIncomeLakh: number | null;
  heightCm: number | null;
  maritalStatus: string;
  diet?: string | null;
  familyType?: string | null;
  fatherWork?: string | null;
  motherWork?: string | null;
  brothers?: number | null;
  sisters?: number | null;
  manglik?: string | null;
  smokes?: string | null;
  drinks?: string | null;
  moves?: string | null;
  about?: string | null;
  managedBy: string;
  phone: string;
};

export async function updateMyProfile(uid: string, d: ProfileInput) {
  await asUser(uid, async (q) => {
    await q(
      `update public.profiles set full_name = $1, religion = $2, community = $3, mother_tongue = $4, city = $5,
              state = $6, education = $7, profession = $8, annual_income_lakh = $9, height_cm = $10,
              marital_status = $11, diet = $12, family_type = $13, manglik = $14, about = $15, managed_by = $16,
              father_work = $17, mother_work = $18, brothers = $19, sisters = $20,
              smokes = $21, drinks = $22, moves = $23
        where id = auth.uid()`,
      [d.fullName, d.religion, d.community ?? null, d.motherTongue ?? null, d.city ?? null, d.state,
       d.education ?? null, d.profession ?? null, d.annualIncomeLakh, d.heightCm, d.maritalStatus,
       d.diet ?? null, d.familyType ?? null, d.manglik ?? null, d.about ?? null, d.managedBy,
       d.fatherWork ?? null, d.motherWork ?? null, d.brothers ?? null, d.sisters ?? null,
       d.smokes ?? null, d.drinks ?? null, d.moves ?? null],
    );
    await q(
      `insert into public.profile_contacts (id, phone) values (auth.uid(), $1)
       on conflict (id) do update set phone = excluded.phone`,
      [d.phone],
    );
  });
}

/** Saves prompt answers. A change to a live profile sends it back to review (profiles_guard). */
export async function setMyPrompts(uid: string, prompts: Prompt[]) {
  await asUser(uid, (q) => q(`update public.profiles set prompts = $1::jsonb where id = auth.uid()`, [JSON.stringify(prompts)]));
}

export async function setMyPhotoPath(uid: string, path: string | null) {
  await asUser(uid, (q) => q(`update public.profiles set photo_path = $1 where id = auth.uid()`, [path]));
}

/** A privacy setting: does not send a live profile back to review (see profiles_guard). */
export async function getEmailPrefs(uid: string): Promise<{ on_interest: boolean; on_people: boolean }> {
  const [r] = await asUser(uid, (q) => q<{ on_interest: boolean; on_people: boolean }>(`select on_interest, on_people from public.email_prefs where id = auth.uid()`));
  return r ?? { on_interest: true, on_people: false };
}

export async function setEmailPrefs(uid: string, onInterest: boolean, onPeople: boolean) {
  await asUser(uid, (q) => q(
    `insert into public.email_prefs (id, on_interest, on_people) values (auth.uid(), $1, $2)
     on conflict (id) do update set on_interest = excluded.on_interest, on_people = excluded.on_people`, [onInterest, onPeople]));
}

export async function setPhotoVisibility(uid: string, vis: "members" | "matches") {
  await asUser(uid, (q) => q(`update public.profiles set photo_visibility = $1 where id = auth.uid()`, [vis]));
}

// ── More photos (up to 4) ────────────────────────────────────────────────────
export const MAX_EXTRA_PHOTOS = 4;

/** Ids of a profile's extra photos that this viewer may see (RLS decides), oldest first. */
export async function extraPhotos(viewerId: string, profileId: string): Promise<string[]> {
  const rows = await asUser(viewerId, (q) => q<{ id: string }>(
    `select id from public.profile_photos where profile_id = $1 order by created_at, id`, [profileId]));
  return rows.map((r) => r.id);
}

export async function addExtraPhoto(uid: string, path: string): Promise<boolean> {
  try {
    await asUser(uid, (q) => q(`insert into public.profile_photos (path) values ($1)`, [path]));
    return true;
  } catch (e) {
    if ((e as { code?: string }).code === "23514") return false; // over the limit
    throw e;
  }
}

/** Deletes one of my extra photos; returns its file path so the file can go too. */
export async function removeExtraPhoto(uid: string, photoId: string): Promise<string | null> {
  const rows = await asUser(uid, (q) => q<{ path: string }>(
    `delete from public.profile_photos where id = $1 and profile_id = auth.uid() returning path`, [photoId]));
  return rows[0]?.path ?? null;
}

export async function myExtraPaths(uid: string): Promise<string[]> {
  const rows = await asUser(uid, (q) => q<{ path: string }>(`select path from public.profile_photos where profile_id = auth.uid()`));
  return rows.map((r) => r.path);
}

export async function setMyStatus(uid: string, status: "pending_review" | "hidden") {
  await asUser(uid, (q) => q(`update public.profiles set status = $1 where id = auth.uid()`, [status]));
}

/** Fields that must be filled before a profile can go for review. */
/** Profile columns still empty that a profile needs before review. Pages label them with `miss.<column>`. */
export const NEEDED_FIELDS = ["religion", "mother_tongue", "city", "state", "education", "profession", "height_cm", "about", "photo_path"] as const;
export type NeededField = (typeof NEEDED_FIELDS)[number];
export function missingFields(p: Profile): NeededField[] {
  return NEEDED_FIELDS.filter((k) => p[k] == null || p[k] === "");
}

// ── Browsing ────────────────────────────────────────────────────────────────
export type BrowseFilters = {
  minAge: number; maxAge: number; religion?: string; state?: string; page: number;
  marital?: string; diet?: string; tongue?: string; community?: string; job?: string; minIncome?: number; manglik?: "yes" | "no"; minHeight?: number; photo?: "1"; clean?: "1"; /** Leave out everyone whose profile this person has opened (signed in only). */ fresh?: "1"; sort?: "new" | "age" | "active" | "guna";
  /** Members only: show exactly these profiles, in this order (one page, already sorted elsewhere). */
  ids?: string[];
  /** Results per page; only the Guna sort asks for more than a page. */
  size?: number;
  /** Brides or grooms, for anyone without a profile of their own (signed-in people always see whom they seek). */
  seek?: "female" | "male";
};
export const PAGE_SIZE = 12;

export async function browse(viewer: Viewer | null, f: BrowseFilters): Promise<{ cards: Card[]; total: number }> {
  const params: unknown[] = [f.minAge, f.maxAge];
  const where: string[] = [];
  // Age filters on whole years, done in the database.
  if (viewer?.isMember) {
    where.push(`p.status = 'approved'`, `p.id <> auth.uid()`,
      `public.age_of(p.id) between $1 and $2`);
  } else {
    where.push(`c.age between $1 and $2`);
  }
  const col = (name: string) => (viewer?.isMember ? `p.${name}` : `c.${name}`);
  const seek = viewer?.seeking ?? f.seek;
  if (seek) { params.push(seek); where.push(`${col("gender")} = $${params.length}`); }
  if (viewer) { params.push(viewer.id); where.push(`${col("id")} <> $${params.length}`); }
  if (f.religion) { params.push(f.religion); where.push(`${col("religion")} = $${params.length}`); }
  if (f.state) { params.push(f.state); where.push(`${col("state")} = $${params.length}`); }
  if (viewer && f.fresh) where.push(`${col("id")} not in (select v.viewed_id from public.my_views_made() v)`);
  if (f.photo) where.push(viewer?.isMember ? `p.photo_path is not null` : `c.has_photo`);
  if (viewer?.isMember) {
    if (f.marital) { params.push(f.marital); where.push(`p.marital_status = $${params.length}::public.marital_status`); }
    if (f.diet) { params.push(f.diet); where.push(`p.diet = $${params.length}::public.diet`); }
    if (f.tongue) { params.push(f.tongue); where.push(`lower(p.mother_tongue) = lower($${params.length})`); }
    // Community is free text ("Agarwal", "Agrawal Baniya"): a part of it matches; % and _ are taken literally.
    if (f.community) { params.push(likePart(f.community)); where.push(`p.community ilike $${params.length}`); }
    // Work or studies: any word of either that starts like this ("CA" finds a CA, not a BCA). Dots do not count: "BTech" is "B.Tech".
    if (f.job) { params.push(f.job); where.push(`replace(concat_ws(' ', p.profession, p.education), '.', '') ~* ('\\m' || $${params.length})`); }
    if (f.minIncome) { params.push(f.minIncome); where.push(`p.annual_income_lakh >= $${params.length}`); }
    if (f.manglik) { params.push(f.manglik); where.push(`p.manglik = $${params.length}::public.manglik`); }
    if (f.minHeight) { params.push(f.minHeight); where.push(`p.height_cm >= $${params.length}`); }
    // Only people who said "no" to both; someone who left it blank has not answered.
    if (f.clean) where.push(`p.smokes = 'no' and p.drinks = 'no'`);
  }
  if (viewer?.isMember && f.ids) {
    params.push(f.ids);
    const n = params.length;
    where.push(`p.id = any($${n}::uuid[])`);
    return runBrowse(viewer, where, params, `array_position($${n}::uuid[], p.id)`, 1);
  }
  const order = viewer?.isMember
    ? (f.sort === "age" ? `public.age_of(p.id) asc, p.id`
      // Most recently active first (members only: active_days is null for anyone else, and older than 14 days).
      : f.sort === "active" ? `public.active_days(p.id) asc nulls last, p.updated_at desc, p.id`
      : `public.is_featured(p.id) desc, p.updated_at desc, p.id`)
    : (f.sort === "age" ? `c.age, c.id`
      // Visitors: a new order each day, so the same people are not always on top (and brides and grooms come mixed).
      : `public.is_featured(c.id) desc, md5(c.id::text || current_date::text)`);
  return runBrowse(viewer, where, params, order, f.page, f.size ?? PAGE_SIZE);
}

/** Whose profiles this person has opened (last 90 days; nobody when they keep their visits private). */
export async function openedIds(uid: string): Promise<Set<string>> {
  return new Set((await asUser(uid, (q) => q<{ viewed_id: string }>(`select viewed_id from public.my_views_made()`))).map((r) => r.viewed_id));
}

/** Members only: every profile id the filters allow (up to 300), in the usual order, for sorting by Guna Milan. */
export async function browseIds(viewer: Viewer, f: BrowseFilters): Promise<string[]> {
  const { cards } = await browse(viewer, { ...f, sort: "new", ids: undefined, page: 1, size: 300 });
  return cards.map((c) => c.id);
}

async function runBrowse(viewer: Viewer | null, where: string[], params: unknown[], order: string, page: number, size = PAGE_SIZE) {
  params.push(size, (page - 1) * size);
  const lim = `limit $${params.length - 1} offset $${params.length}`;

  const sql = viewer?.isMember
    ? `select p.id, p.full_name as name, p.gender, public.age_of(p.id) as age, p.city, p.state,
              p.religion, p.profession, p.education, p.height_cm, p.photo_path is not null as has_photo,
              (p.photo_path is not null and public.photo_visible(p.id)) as photo_shown,
              p.photo_visibility = 'matches' as photo_for_matches,
              public.active_days(p.id) as active_days, p.prompts -> 0 as quote, public.is_featured(p.id) as featured, public.is_checked(p.id) as checked,
              (select case when i.status = 'accepted' then 'matched'
                      when i.status = 'pending' and i.from_id = auth.uid() then 'sent'
                      when i.status = 'pending' then 'received' end
                 from public.interests i
                where (i.from_id = auth.uid() and i.to_id = p.id) or (i.to_id = auth.uid() and i.from_id = p.id)
                order by i.created_at desc limit 1) as rel,
              (select i.id from public.interests i where i.from_id = p.id and i.to_id = auth.uid() and i.status = 'pending'
                order by i.created_at desc limit 1) as rcv_id,
              count(*) over ()::int as total
         from public.profiles p where ${where.join(" and ")}
        order by ${order} ${lim}`
    : `select c.id, c.first_name as name, c.gender, c.age, c.city, c.state, c.religion, c.profession, c.has_photo, c.photo_for_matches, public.is_featured(c.id) as featured, public.is_checked(c.id) as checked,
              ${viewer ? `(select case when i.status = 'accepted' then 'matched'
                      when i.status = 'pending' and i.from_id = auth.uid() then 'sent'
                      when i.status = 'pending' then 'received' end
                 from public.interests i
                where (i.from_id = auth.uid() and i.to_id = c.id) or (i.to_id = auth.uid() and i.from_id = c.id)
                order by i.created_at desc limit 1) as rel,
              (select i.id from public.interests i where i.from_id = c.id and i.to_id = auth.uid() and i.status = 'pending'
                order by i.created_at desc limit 1) as rcv_id` : "null::text as rel, null::uuid as rcv_id"},
              count(*) over ()::int as total
         from public.profile_cards c where ${where.join(" and ")}
        order by ${order} ${lim}`;

  const rows = await asUser(viewer?.id ?? null, (q) => q<Card & { total: number }>(sql, params));
  return { cards: rows.map(({ total: _t, ...c }) => c), total: rows[0]?.total ?? 0 };
}

// ── Partner preferences and suggestions ─────────────────────────────────────
export type Prefs = { age_min: number; age_max: number; religions: string[]; states: string[]; marital: string[];
  /** Leave out profiles marked manglik (members only: the public card has no such field). */
  no_manglik?: boolean;
  /** Shortest height wanted, in cm (members only). */
  min_height?: number | null;
  /** Part of a community name, e.g. "Agarwal" (members only). */
  community?: string | null;
  /** Only vegetarian or vegan profiles (members only). */
  veg_only?: boolean };

export async function getPrefs(uid: string): Promise<Prefs | null> {
  return asUser(uid, async (q) => {
    const [p] = await q<Prefs>(
      `select age_min, age_max, religions, states, marital::text[] as marital, no_manglik, min_height, community, veg_only from public.partner_prefs where id = auth.uid()`);
    return p ?? null;
  });
}

/** Saves preferences. noManglik and minHeight are only changed when given (the one-tap actions leave them as they are). */
export async function savePrefs(uid: string, p: { ageMin: number; ageMax: number; religions: string[]; states: string[]; marital: string[];
  noManglik?: boolean; minHeight?: number | null; community?: string | null; vegOnly?: boolean }) {
  const setExtras = p.noManglik !== undefined;
  await asUser(uid, (q) => q(
    `insert into public.partner_prefs (id, age_min, age_max, religions, states, marital, no_manglik, min_height, community, veg_only)
     values (auth.uid(), $1, $2, $3, $4, $5::public.marital_status[], coalesce($6::boolean, false), $7::smallint, $9, coalesce($10::boolean, false))
     on conflict (id) do update set age_min = excluded.age_min, age_max = excluded.age_max,
       religions = excluded.religions, states = excluded.states, marital = excluded.marital,
       no_manglik = case when $8 then excluded.no_manglik else public.partner_prefs.no_manglik end,
       min_height = case when $8 then excluded.min_height else public.partner_prefs.min_height end,
       community = case when $8 then excluded.community else public.partner_prefs.community end,
       veg_only = case when $8 then excluded.veg_only else public.partner_prefs.veg_only end`,
    [p.ageMin, p.ageMax, p.religions, p.states, p.marital, setExtras ? !!p.noManglik : null, setExtras ? (p.minHeight ?? null) : null, setExtras,
     setExtras ? (p.community || null) : null, setExtras ? !!p.vegOnly : null]));
}

/** The member-only preference rules (manglik, height) as SQL, added to `where`. */
function memberPrefRules(prefs: Prefs, params: unknown[], where: string[]) {
  if (prefs.no_manglik) where.push(`p.manglik is distinct from 'yes'`);
  if (prefs.min_height) { params.push(prefs.min_height); where.push(`p.height_cm >= $${params.length}`); }
  if (prefs.community) { params.push(likePart(prefs.community)); where.push(`p.community ilike $${params.length}`); }
  if (prefs.veg_only) where.push(`p.diet in ('veg', 'vegan')`);
}

/** "%text%" for ILIKE, with %, _ and backslash taken literally. */
function likePart(s: string) {
  return `%${s.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
}

/** Up to six people who fit my preferences and with whom I have no interest yet, best first (lib/rank.ts). */
export async function suggestions(viewer: Viewer, prefs: Prefs): Promise<Card[]> {
  if (!viewer.seeking) return [];
  const params: unknown[] = [viewer.seeking, prefs.age_min, prefs.age_max];
  const t = viewer.isMember ? "p" : "c";
  const where = [`${t}.gender = $1`, `${t}.id <> auth.uid()`,
    `not exists (select 1 from public.interests i where (i.from_id = auth.uid() and i.to_id = ${t}.id)
                                                  or (i.to_id = auth.uid() and i.from_id = ${t}.id))`];
  where.push(viewer.isMember ? `public.age_of(p.id) between $2 and $3` : `c.age between $2 and $3`);
  if (prefs.religions.length) { params.push(prefs.religions); where.push(`${t}.religion = any($${params.length})`); }
  if (prefs.states.length) { params.push(prefs.states); where.push(`${t}.state = any($${params.length})`); }
  if (viewer.isMember) {
    where.push(`p.status = 'approved'`);
    if (prefs.marital.length) { params.push(prefs.marital); where.push(`p.marital_status = any($${params.length}::public.marital_status[])`); }
    memberPrefRules(prefs, params, where);
  }
  const sql = viewer.isMember
    ? `select p.id, p.full_name as name, p.gender, public.age_of(p.id) as age, p.city, p.state, p.religion,
              p.profession, p.education, p.height_cm, p.photo_path is not null as has_photo,
              (p.photo_path is not null and public.photo_visible(p.id)) as photo_shown,
              p.photo_visibility = 'matches' as photo_for_matches,
              public.active_days(p.id) as active_days, p.prompts -> 0 as quote, public.is_checked(p.id) as checked, p.mother_tongue, p.diet, p.family_type
         from public.profiles p where ${where.join(" and ")}
        order by coalesce(public.active_days(p.id), 99), p.updated_at desc limit 120`
    : `select c.id, c.first_name as name, c.gender, c.age, c.city, c.state, c.religion, c.profession, c.has_photo, c.photo_for_matches, public.is_checked(c.id) as checked,
              null as mother_tongue, null as diet, null as family_type
         from public.profile_cards c where ${where.join(" and ")}
        order by c.has_photo desc, c.id limit 120`;
  // The 120 most recently active are weighed; past that nobody would be shown today anyway.
  const [rows, opened, me] = await Promise.all([
    asUser(viewer.id, (q) => q<Card & Pick<Profile, "mother_tongue" | "diet" | "family_type">>(sql, params)),
    openedIds(viewer.id),
    getMyProfile(viewer.id),
  ]);
  if (!me || !rows.length) return [];
  // What the others are looking for: read by the server only, and used for the order only.
  const wishes = await asService((q) => q<Prefs & { id: string }>(
    `select id, age_min, age_max, religions, states, marital::text[] as marital, no_manglik, min_height, community, veg_only
       from public.partner_prefs where id = any($1::uuid[])`, [rows.map((r) => r.id)]));
  const wish = new Map(wishes.map((w) => [w.id, w]));
  const byId = new Map(rows.map((r) => [r.id, r]));
  const day = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const order = rankSuggestions(me, rows.map((r) => ({
    id: r.id, facts: r, prefs: wish.get(r.id) ?? null, photo: r.photo_shown ?? r.has_photo, activeDays: r.active_days ?? null, seen: opened.has(r.id),
  })), day);
  return order.slice(0, 6).map(({ id, common }) => ({ ...byId.get(id)!, common, opened: opened.has(id) }));
}

/** How many people fit these preferences right now (RLS decides who is counted; interests are not excluded). */
export async function countForPrefs(viewer: Viewer, prefs: Prefs): Promise<number> {
  if (!viewer.seeking) return 0;
  const params: unknown[] = [viewer.seeking, prefs.age_min, prefs.age_max];
  const t = viewer.isMember ? "p" : "c";
  const where = [`${t}.gender = $1`, `${t}.id <> auth.uid()`,
    viewer.isMember ? `public.age_of(p.id) between $2 and $3` : `c.age between $2 and $3`];
  if (prefs.religions.length) { params.push(prefs.religions); where.push(`${t}.religion = any($${params.length})`); }
  if (prefs.states.length) { params.push(prefs.states); where.push(`${t}.state = any($${params.length})`); }
  if (viewer.isMember) {
    where.push(`p.status = 'approved'`);
    if (prefs.marital.length) { params.push(prefs.marital); where.push(`p.marital_status = any($${params.length}::public.marital_status[])`); }
    memberPrefRules(prefs, params, where);
  }
  const from = viewer.isMember ? "public.profiles p" : "public.profile_cards c";
  const [r] = await asUser(viewer.id, (q) => q<{ n: number }>(`select count(*)::int as n from ${from} where ${where.join(" and ")}`, params));
  return r?.n ?? 0;
}

export type InterestState = "none" | "sent" | "received" | "matched" | "declined";

export type ProfileView =
  | { kind: "full"; profile: Profile; /** What the team has checked, by hand. */ checks: string[]; phone: string | null; interest: InterestState; /** The interest was sent by the viewer (so a "not now" came from the other side). */ interestMine: boolean; interestId: string | null; note: string | null; saved: boolean }
  | { kind: "card"; card: Card; saved: boolean;
      /** Their interest in the viewer, still waiting for an answer (so it can be answered right here). */
      received: { id: string; note: string | null } | null };

/** How many more interests this member may send today (their plan's daily limit minus the last 24 hours). */
export async function interestsLeft(uid: string): Promise<number> {
  const [r] = await asUser(uid, (q) => q<{ n: number }>(`select greatest(public.interest_limit() - public.interests_sent_today(), 0)::int as n`));
  return r?.n ?? 0;
}

/** The profile behind a PremSetu ID, if this viewer may see its card (approved, not blocked), or their own. */
export async function profileIdByRef(viewer: Viewer | null, ref: number): Promise<string | null> {
  return asUser(viewer?.id ?? null, async (q) => {
    const [c] = await q<{ id: string }>(`select id from public.profile_cards where ref = $1`, [ref]);
    if (c) return c.id;
    if (!viewer) return null;
    const [own] = await q<{ id: string }>(`select id from public.profiles where ref = $1 and id = auth.uid()`, [ref]);
    return own?.id ?? null;
  });
}

export async function viewProfile(viewer: Viewer | null, id: string): Promise<ProfileView | null> {
  if (viewer) await restoreDemoShortlist(viewer.id);
  return asUser(viewer?.id ?? null, async (q) => {
    if (viewer) {
      const [p] = await q<Profile>(`select ${PROFILE_COLS} from public.profiles p where p.id = $1`, [id]);
      if (p) {
        const [c] = await q<{ phone: string }>(`select phone from public.profile_contacts where id = $1`, [id]);
        const [i] = await q<{ id: string; from_id: string; status: string; note: string | null }>(
          `select id, from_id, status, note from public.interests
            where (from_id = auth.uid() and to_id = $1) or (from_id = $1 and to_id = auth.uid())
            order by (status = 'accepted') desc, (status = 'pending') desc, created_at desc limit 1`,
          [id],
        );
        let interest: InterestState = "none";
        if (i?.status === "accepted") interest = "matched";
        else if (i?.status === "declined") interest = "declined";
        else if (i) interest = i.from_id === viewer.id ? "sent" : "received";
        const saved = await isSaved(q, id);
        const [k] = await q<{ checks: string[] }>(`select public.checks_of($1) as checks`, [id]);
        return { kind: "full", profile: p, checks: k?.checks ?? [], phone: c?.phone ?? null, interest, interestMine: i?.from_id === viewer.id, interestId: i?.id ?? null, note: i?.note ?? null, saved };
      }
    }
    const [card] = await q<Card>(
      `select id, ref, first_name as name, gender, age, city, state, religion, profession, has_photo, photo_for_matches, public.is_checked(id) as checked
         from public.profile_cards where id = $1`,
      [id],
    );
    if (!card) return null;
    const [r] = viewer
      ? await q<{ id: string; note: string | null }>(
          `select id, note from public.interests where from_id = $1 and to_id = auth.uid() and status = 'pending' limit 1`, [id])
      : [];
    return { kind: "card", card, saved: viewer ? await isSaved(q, id) : false, received: r ?? null };
  });
}


async function isSaved(q: Q, id: string) {
  const [s] = await q<{ x: number }>(`select 1 as x from public.shortlist where user_id = auth.uid() and profile_id = $1`, [id]);
  return !!s;
}

// ── Shortlist and blocks ────────────────────────────────────────────────────
/** Demo only: put back the shortlist kept in the visitor's cookie (see lib/demo-shortlist.ts). */
async function restoreDemoShortlist(uid: string): Promise<void> {
  const ids = await demoSavedCopy(uid);
  if (ids === null) return;
  await asUser(uid, async (q) => {
    await q(`delete from public.shortlist where user_id = auth.uid() and not (profile_id = any($1::uuid[]))`, [ids]);
    // One insert, limited to people this person may save (same rule as the RLS policy), so a stale id is skipped.
    await q(
      `insert into public.shortlist (user_id, profile_id)
       select auth.uid(), c.id from public.profile_cards c, public.profiles me
        where c.id = any($1::uuid[]) and me.id = auth.uid() and c.gender = me.seeking
       on conflict do nothing`,
      [ids],
    );
  });
}

export async function setSaved(uid: string, id: string, save: boolean): Promise<boolean> {
  try {
    await asUser(uid, (q) => save
      ? q(`insert into public.shortlist (user_id, profile_id) values (auth.uid(), $1) on conflict do nothing`, [id])
      : q(`delete from public.shortlist where user_id = auth.uid() and profile_id = $1`, [id]));
    return true;
  } catch (e) {
    if ((e as { code?: string }).code === "42501") return false;
    throw e;
  }
}

/** The ids on this person's shortlist (their own rows only, by RLS), to draw the heart on cards. */
export async function savedIds(uid: string): Promise<Set<string>> {
  await restoreDemoShortlist(uid);
  const rows = await asUser(uid, (q) => q<{ profile_id: string }>(`select profile_id from public.shortlist where user_id = auth.uid()`));
  return new Set(rows.map((r) => r.profile_id));
}

/** Who is on my shortlist right now, straight from the database (the demo's cookie copy starts from it). */
export async function dbSavedIds(uid: string): Promise<string[]> {
  return (await asUser(uid, (q) => q<{ profile_id: string }>(`select profile_id from public.shortlist where user_id = auth.uid() order by created_at desc`))).map((r) => r.profile_id);
}

export async function myShortlist(uid: string): Promise<Card[]> {
  await restoreDemoShortlist(uid);
  return asUser(uid, (q) => q<Card>(
    `select c.id, c.first_name as name, c.gender, c.age, c.city, c.state, c.religion, c.profession, c.has_photo, public.is_checked(c.id) as checked,
            c.photo_for_matches, (c.has_photo and public.photo_visible(c.id)) as photo_shown,
            -- Members' own access rules let them read the full row: the same height, education and
            -- activity their other lists show. For anyone else the join finds nothing and these stay empty.
            p.education, p.height_cm, case when p.id is not null then public.active_days(p.id) end as active_days,
            (select case when i.status = 'accepted' then 'matched'
                      when i.status = 'pending' and i.from_id = auth.uid() then 'sent'
                      when i.status = 'pending' then 'received' end
                 from public.interests i
                where (i.from_id = auth.uid() and i.to_id = c.id) or (i.to_id = auth.uid() and i.from_id = c.id)
                order by i.created_at desc limit 1) as rel,
            (select i.id from public.interests i where i.from_id = c.id and i.to_id = auth.uid() and i.status = 'pending'
              order by i.created_at desc limit 1) as rcv_id
       from public.shortlist s join public.profile_cards c on c.id = s.profile_id
       left join public.profiles p on p.id = c.id
      where s.user_id = auth.uid() order by s.created_at desc`));
}

/** Full profiles of up to three people on my own shortlist, for the side-by-side view.
 *  Read under my own access rules, so a non-member gets nothing back and sees the cards instead. */
export async function compareProfiles(uid: string, ids: string[]): Promise<Profile[]> {
  if (ids.length === 0) return [];
  return asUser(uid, (q) => q<Profile>(
    `select ${PROFILE_COLS} from public.profiles p
      where p.id = any($1::uuid[])
        and p.id in (select profile_id from public.shortlist where user_id = auth.uid())`,
    [ids.slice(0, 3)],
  ));
}

export async function blockProfile(uid: string, id: string) {
  await asUser(uid, async (q) => {
    await q(`insert into public.blocks (blocker_id, blocked_id) values (auth.uid(), $1) on conflict do nothing`, [id]);
  });
}

export async function unblockProfile(uid: string, id: string) {
  await asUser(uid, (q) => q(`delete from public.blocks where blocker_id = auth.uid() and blocked_id = $1`, [id]));
}

/** Names of people I blocked. Their profiles are hidden from me, so the name comes via the service role. */
export async function myBlocks(uid: string) {
  const ids = await asUser(uid, (q) => q<{ blocked_id: string; created_at: string }>(
    `select blocked_id, created_at::text from public.blocks where blocker_id = auth.uid() order by created_at desc`));
  if (!ids.length) return [];
  return asService((q) => q<{ id: string; name: string; created_at: string }>(
    `select p.id, split_part(p.full_name, ' ', 1) as name, b.created_at
       from unnest($1::uuid[], $2::text[]) as b(id, created_at) join public.profiles p on p.id = b.id`,
    [ids.map((i) => i.blocked_id), ids.map((i) => i.created_at)]));
}

/** For the header badge: interests waiting for my answer. */
export async function pendingReceivedCount(uid: string): Promise<number> {
  const [r] = await asUser(uid, (q) => q<{ n: number }>(
    `select count(*)::int as n from public.interests i join public.profile_cards c on c.id = i.from_id
      where i.to_id = auth.uid() and i.status = 'pending'`));
  return r?.n ?? 0;
}

/** Can this viewer see this person's photo? Same rule as the full profile. */
export async function photoPathFor(viewerId: string | null, id: string, photoId?: string): Promise<string | null> {
  if (!viewerId) return null;
  return asUser(viewerId, async (q) => {
    if (photoId) {
      // RLS on profile_photos applies the same rule as the main photo (profile readable + photo_visible).
      const [x] = await q<{ path: string }>(`select path from public.profile_photos where id = $1 and profile_id = $2`, [photoId, id]);
      return x?.path ?? null;
    }
    const [p] = await q<{ photo_path: string | null }>(`select photo_path from public.profiles where id = $1 and public.photo_visible(id)`, [id]);
    return p?.photo_path ?? null;
  });
}

// ── Interests ───────────────────────────────────────────────────────────────
/** "resent": sent again to someone you took an interest back from in the last 7 days. It counts, but is not emailed again. */
export async function sendInterest(uid: string, toId: string, note: string | null = null): Promise<"sent" | "resent" | "already" | "not_allowed"> {
  try {
    return await asUser(uid, async (q) => {
      const rows = await q(`insert into public.interests (from_id, to_id, note) values (auth.uid(), $1, $2) on conflict do nothing returning to_id`, [toId, note]);
      if (!rows.length) return "already" as const;
      const [r] = await q<{ again: boolean }>(`select public.interest_resent($1) as again`, [toId]);
      return r?.again ? "resent" as const : "sent" as const;
    });
  } catch (e) {
    if ((e as { code?: string }).code === "42501") return "not_allowed";
    throw e;
  }
}

/** Returns who sent the interest (for the "you have a match" email), or null if nothing changed. */
export async function answerInterest(uid: string, interestId: string, accept: boolean): Promise<string | null> {
  const rows = await asUser(uid, (q) =>
    q<{ from_id: string }>(`update public.interests set status = $2, responded_at = now() where id = $1 and to_id = auth.uid()
        returning from_id`,
      [interestId, accept ? "accepted" : "declined"]),
  );
  return rows[0]?.from_id ?? null;
}

export async function withdrawInterest(uid: string, interestId: string) {
  await asUser(uid, (q) => q(`delete from public.interests where id = $1 and from_id = auth.uid()`, [interestId]));
}

export type InterestRow = {
  id: string; other_id: string; name: string; gender: Gender; age: number; city: string | null; status: string; created_at: string; note: string | null;
  /** Public-card facts (any signed-in person may see these), for "religion · work" and what you have in common. */
  state: string | null; religion: string | null; profession: string | null;
  /** The viewer may load their photo (the photo rule, decided by the database, as on cards). */
  photo_shown: boolean;
};

export async function myInterests(uid: string) {
  return asUser(uid, async (q) => {
    // Names come from the public card view, so they show even for non-members.
    const base = `select i.id, c.id as other_id, c.first_name as name, c.gender, c.age, c.city, c.state, c.religion, c.profession, i.status, i.created_at::text, i.note,
                         (c.has_photo and public.photo_visible(c.id)) as photo_shown
                    from public.interests i join public.profile_cards c on c.id = `;
    const received = await q<InterestRow>(`${base} i.from_id where i.to_id = auth.uid() and i.status = 'pending' order by i.created_at desc`);
    const sent = await q<InterestRow>(`${base} i.to_id where i.from_id = auth.uid() and i.status <> 'accepted' order by i.created_at desc`);
    const matches = await q<InterestRow>(
      `${base} case when i.from_id = auth.uid() then i.to_id else i.from_id end
        where (i.from_id = auth.uid() or i.to_id = auth.uid()) and i.status = 'accepted'
        order by i.responded_at desc nulls last`,
    );
    return { received, sent, matches };
  });
}

export type AwayMatch = { id: string; name: string; updating: boolean };

const AWAY_FROM = {
  match: `select case when from_id = auth.uid() then to_id else from_id end as id from public.interests
           where status = 'accepted' and (from_id = auth.uid() or to_id = auth.uid())`,
  sent: `select to_id as id from public.interests where status = 'pending' and from_id = auth.uid()`,
  saved: `select profile_id as id from public.shortlist where user_id = auth.uid()`,
} as const;

/** People in one of my lists whose profile is not open right now: edited and being read by the team, or closed by them.
 *  The public cards leave them out, so without this a match would vanish without a word whenever the other family
 *  corrects a line. Only a first name comes from the service role, only for people already in that list of mine, and
 *  never across a block (either way). */
export async function awayPeople(uid: string, from: keyof typeof AWAY_FROM): Promise<AwayMatch[]> {
  const ids = await asUser(uid, (q) => q<{ id: string }>(AWAY_FROM[from]));
  if (!ids.length) return [];
  return asService((q) => q<AwayMatch>(
    `select p.id, split_part(p.full_name, ' ', 1) as name, p.status = 'pending_review' as updating
       from public.profiles p
      where p.id = any($1::uuid[]) and p.status in ('pending_review', 'hidden')
        and not exists (select 1 from public.blocks b where (b.blocker_id = $2 and b.blocked_id = p.id) or (b.blocker_id = p.id and b.blocked_id = $2))
      order by p.full_name`, [ids.map((i) => i.id), uid]));
}

export type ActivityRow = InterestRow & { mine: boolean; responded_at: string | null };

/** Everything that happened between you and others, newest first: interest sent and received,
 *  answers, matches. The Activity page turns these into a short timeline. */
export async function myActivity(uid: string): Promise<ActivityRow[]> {
  return asUser(uid, (q) => q<ActivityRow>(
    `select i.id, c.id as other_id, c.first_name as name, c.gender, c.age, c.city, c.state, c.religion, c.profession, i.status::text as status,
            i.created_at::text, i.responded_at::text, i.note, (i.from_id = auth.uid()) as mine,
            (c.has_photo and public.photo_visible(c.id)) as photo_shown
       from public.interests i
       join public.profile_cards c on c.id = case when i.from_id = auth.uid() then i.to_id else i.from_id end
      where i.from_id = auth.uid() or i.to_id = auth.uid()
      order by coalesce(i.responded_at, i.created_at) desc
      limit 60`));
}

/** Phone numbers for these people that the viewer may see (RLS on profile_contacts: owner, admins,
 *  and matched members); anyone else is simply missing from the map. */
export async function visiblePhones(uid: string, ids: string[]): Promise<Map<string, string>> {
  if (!ids.length) return new Map();
  const rows = await asUser(uid, (q) =>
    q<{ id: string; phone: string }>(`select id, phone from public.profile_contacts where id = any($1::uuid[])`, [ids]));
  return new Map(rows.map((r) => [r.id, r.phone]));
}

export async function reportProfile(uid: string, reportedId: string, reason: string) {
  await asUser(uid, (q) =>
    q(`insert into public.reports (reporter_id, reported_id, reason) values (auth.uid(), $1, $2)
       on conflict do nothing`, [reportedId, reason]), // no column list: naming one asks for the right to read reports, which members do not have
  );
}

// ── Payments (server only) ──────────────────────────────────────────────────
export async function recordOrder(uid: string, provider: string, orderId: string, amountPaise: number, product: string) {
  await asService((q) =>
    q(`insert into public.payments (user_id, provider, provider_order_id, amount_paise, product) values ($1, $2, $3, $4, $5)`,
      [uid, provider, orderId, amountPaise, product]),
  );
}

export async function getOrder(orderId: string) {
  return asService(async (q) => {
    const [o] = await q<{ user_id: string | null; amount_paise: number; status: string; provider: string; product: string }>(
      `select user_id, amount_paise, status, provider, product from public.payments where provider_order_id = $1`, [orderId]);
    return o ?? null;
  });
}

/** Only after the gateway's signature has been verified. Safe to call twice. */
export async function completeOrder(orderId: string): Promise<string | null> {
  return asService(async (q) => {
    const [r] = await q<{ u: string | null }>(`select public.complete_payment($1) as u`, [orderId]);
    return r?.u ?? null;
  });
}

// ── Pay by UPI directly (round 18) ───────────────────────────────────────────
export type UpiClaim = { order: string; utr: string; status: "created" | "paid" | "failed"; review_note: string | null; claimed_at: string };

/** The person's latest UPI claim, read as them (RLS: own rows only). */
export async function myUpiClaim(uid: string): Promise<UpiClaim | null> {
  const [r] = await asUser(uid, (q) => q<UpiClaim>(
    `select provider_order_id as order, utr, status::text as status, review_note, claimed_at::text
       from public.payments where user_id = auth.uid() and provider = 'upi'
      order by created_at desc limit 1`));
  return r ?? null;
}

/**
 * Records "I paid, here is my UTR". Server-written, like every payment row; the amount is the
 * server's price, never the browser's. Grants nothing: an admin confirms it after checking the bank.
 */
export async function recordUpiClaim(uid: string, orderId: string, amountPaise: number, utr: string, product: string):
  Promise<"ok" | "used" | "waiting" | "member"> {
  return asService(async (q) => {
    const [p] = await q<{ ok: boolean; registered: boolean }>(
      `select true as ok, public.is_registered($1) as registered from public.profiles where id = $1`, [uid]);
    // Nothing to pay for: no profile, or the registration fee again.
    if (!p || (product === "registration" && p.registered)) return "member";
    try {
      await q(`insert into public.payments (user_id, provider, provider_order_id, amount_paise, utr, claimed_at, product)
               values ($1, 'upi', $2, $3, $4, now(), $5)`, [uid, orderId, amountPaise, utr, product]);
      return "ok";
    } catch (e) {
      const c = (e as { constraint?: string }).constraint;
      if (c === "payments_utr_once") return "used";
      if (c === "payments_one_open_upi") return "waiting";
      throw e;
    }
  });
}

export type UpiToCheck = { order: string; user_id: string | null; name: string | null; phone: string | null; amount_paise: number; utr: string; claimed_at: string; product: string };

export async function adminUpiQueue(uid: string): Promise<UpiToCheck[]> {
  return asUser(uid, (q) => q<UpiToCheck>(
    `select y.provider_order_id as order, y.user_id, p.full_name as name, c.phone, y.amount_paise, y.utr, y.claimed_at::text, y.product
       from public.payments y
       left join public.profiles p on p.id = y.user_id
       left join public.profile_contacts c on c.id = y.user_id
      where y.provider = 'upi' and y.status = 'created'
      order by y.claimed_at`));
}

/** Admin confirms or refuses a UPI claim (logged in the database). Returns the member's id. */
export async function adminReviewUpi(uid: string, orderId: string, ok: boolean, note: string | null): Promise<string | null> {
  const [r] = await asUser(uid, (q) => q<{ u: string | null }>(`select public.admin_review_upi($1, $2, $3) as u`, [orderId, ok, note]));
  return r?.u ?? null;
}

export async function markOrderFailed(orderId: string) {
  await asService((q) =>
    q(`update public.payments set status = 'failed' where provider_order_id = $1 and status = 'created'`, [orderId]),
  );
}

// ── Admin (each query still runs as the admin user; RLS checks is_admin) ───
export async function adminQueue(uid: string) {
  return asUser(uid, (q) =>
    q<Profile & { email: string | null; review_changes: string[] | null; asked: ReviewReply | null }>(
      `select ${PROFILE_COLS}, c.changes as review_changes,
              case when r.user_id is not null then jsonb_build_object('reasons', r.reasons, 'message', r.message, 'at', r.at) end as asked
         from public.profiles p
         left join public.admin_review_changes() c on c.id = p.id
         left join public.review_replies r on r.user_id = p.id
        where p.status = 'pending_review' order by p.updated_at asc`,
    ),
  );
}

/** The team's decision. Returns what to tell the member, if anything ("live", "changes_live" or "sent_back"). */
export async function adminReview(uid: string, id: string, status: "approved" | "draft" | "hidden", note: string | null, reasons: ReviewReason[], message: string | null) {
  const [r] = await asUser(uid, (q) => q<{ news: ReviewNews | null }>(`select public.admin_review($1, $2, $3, $4, $5) as news`, [id, status, note, reasons, message]));
  return r?.news ?? null;
}

/** What the team asked this member to change, or null. Row rules: only their own. */
export async function myReviewReply(uid: string): Promise<ReviewReply | null> {
  const [r] = await asUser(uid, (q) => q<ReviewReply>(`select reasons, message, at from public.review_replies where user_id = $1`, [uid]));
  return r ?? null;
}

export async function adminResolveReport(uid: string, id: string, hide: boolean, note: string | null) {
  await asUser(uid, (q) => q(`select public.admin_resolve_report($1, $2, $3)`, [id, hide, note]));
}

export async function adminReports(uid: string) {
  return asUser(uid, (q) => q<{ id: string; reported_id: string; name: string; reason: string; created_at: string; status: string; same: number }>(
    `select r.id, r.reported_id, p.full_name as name, r.reason, r.created_at::text, p.status::text,
            (select count(*)::int from public.reports r2 where r2.reported_id = r.reported_id and r2.resolved_at is null) as same
       from public.reports r join public.profiles p on p.id = r.reported_id
      where r.resolved_at is null order by r.created_at desc limit 50`));
}

/** Jyotish Baba questions asked today (India time), and by how many people: numbers only, to keep an eye on AI cost.
 *  The members' own counts are private to them, so this reads with the service role; call it only after requireAdmin. */
export async function adminBabaToday(): Promise<{ asked: number; people: number }> {
  const [r] = await asService((q) => q<{ asked: number; people: number }>(
    `select coalesce(sum(asked), 0)::int as asked, count(*)::int as people from public.astro_usage
      where day = (now() at time zone 'Asia/Kolkata')::date and asked > 0`));
  return r ?? { asked: 0, people: 0 };
}

// ── Your data (DPDP Act: right to access) ─────────────────────────────────
/**
 * Everything PremSetu keeps about this person, as one JSON object. Every query runs as the
 * person (RLS applies), so it can only hold what they may already see. Other people appear
 * by id and, where their card is still visible, first name only; notes other people wrote are left out.
 */
export async function myDataExport(uid: string, email: string): Promise<Record<string, unknown>> {
  // Two server-only records about you, read by the server for you alone (uid comes from your session).
  const server = await asService(async (q) => ({
    last_reminder_email: (await q<{ at: string }>(`select last_sent as at from public.digest_log where user_id = $1`, [uid]))[0]?.at ?? null,
    other_emails: (await q<{ j: unknown }>(`select jsonb_build_object('last_weekly_new_people_email', people_at, 'last_plan_ending_email_was_for', plan_for) as j
      from public.mail_log where user_id = $1`, [uid]))[0]?.j ?? null,
    interests_sent_last_7_days: (await q<{ j: unknown }>(
      `select jsonb_build_object('to', to_id, 'sent', at) as j from public.interest_sends where from_id = $1 order by at`, [uid])).map((r) => r.j),
  }));
  const mine = await asUser(uid, async (q) => {
    const one = async (sql: string) => (await q<{ j: unknown }>(sql))[0]?.j ?? null;
    const many = async (sql: string) => (await q<{ j: unknown }>(sql)).map((r) => r.j);
    const first = `(select c.first_name from public.profile_cards c where c.id = %s)`;
    return {
      exported_at: new Date().toISOString(),
      account: { id: uid, email },
      profile: await one(`select to_jsonb(x) || jsonb_build_object('date_of_birth', public.dob_of(x.id)) as j
        from (select ${PLAIN_COLS} from public.profiles p where p.id = auth.uid()) x`),
      phone: await one(`select to_jsonb(c) as j from public.profile_contacts c where c.id = auth.uid()`),
      photos: {
        main: await one(`select to_jsonb(photo_path) as j from public.profiles where id = auth.uid()`),
        more: await many(`select jsonb_build_object('path', path, 'added', created_at) as j from public.profile_photos
          where profile_id = auth.uid() order by created_at`),
      },
      partner_preferences: await one(`select to_jsonb(x) - 'id' as j from public.partner_prefs x where x.id = auth.uid()`),
      email_settings: await one(`select to_jsonb(x) - 'id' as j from public.email_prefs x where x.id = auth.uid()`),
      days_since_last_active: await one(`select to_jsonb(public.active_days(auth.uid())) as j`),
      interests_sent: await many(`select jsonb_build_object('to', i.to_id, 'first_name', ${first.replace("%s", "i.to_id")},
          'status', i.status, 'your_note', i.note, 'sent', i.created_at, 'answered', i.responded_at) as j
        from public.interests i where i.from_id = auth.uid() order by i.created_at`),
      interests_received: await many(`select jsonb_build_object('from', i.from_id, 'first_name', ${first.replace("%s", "i.from_id")},
          'status', i.status, 'received', i.created_at, 'answered', i.responded_at) as j
        from public.interests i where i.to_id = auth.uid() order by i.created_at`),
      shortlist: await many(`select jsonb_build_object('profile', s.profile_id, 'first_name', ${first.replace("%s", "s.profile_id")},
          'saved', s.created_at) as j from public.shortlist s where s.user_id = auth.uid() order by s.created_at`),
      blocked: await many(`select jsonb_build_object('profile', b.blocked_id, 'blocked', b.created_at) as j
        from public.blocks b where b.blocker_id = auth.uid() order by b.created_at`),
      payments: await many(`select jsonb_build_object('order', provider_order_id, 'provider', provider, 'amount_rupees', amount_paise / 100.0,
          'status', status, 'created', created_at, 'paid', paid_at, 'utr', utr, 'review_note', review_note,
          'refunded', refunded_at) as j from public.payments where user_id = auth.uid() order by created_at`),
      what_the_team_asked_you_to_change: await one(`select jsonb_build_object('reasons', reasons, 'message', message, 'sent', at) as j
          from public.review_replies where user_id = auth.uid()`),
      checks_our_team_did: await many(`select jsonb_build_object('check', kind, 'done', at) as j from public.team_checks where user_id = auth.uid() order by at`),
      birth_details: await one(`select jsonb_build_object('time', to_char(birth_time, 'HH24:MI'), 'place', birth_place, 'updated', updated_at) as j
          from public.birth_details where user_id = auth.uid()`),
      jyotish_baba_questions_per_day: await many(`select jsonb_build_object('day', day, 'asked', asked) as j
          from public.astro_usage where user_id = auth.uid() order by day`),
      kundali_readings: await many(`select jsonb_build_object('language', lang, 'written', created_at, 'text', body) as j
          from public.astro_readings where user_id = auth.uid() order by created_at`),
      profiles_you_viewed: await many(`select jsonb_build_object('profile', v.viewed_id, 'first_name', ${first.replace("%s", "v.viewed_id")},
          'last_viewed', v.last_at) as j from public.my_views_made() v`),
      seen_by_others_setting: await one(`select jsonb_build_object('hide_my_views', public.my_hide_views()) as j`),
      call_back_requests: await many(`select jsonb_build_object('asked', created_at, 'done', done_at) as j
          from public.callback_requests where user_id = auth.uid() order by created_at`),
      family_link: await one(`select jsonb_build_object('made', created_at, 'works_until', expires_at) as j
          from public.family_links where user_id = auth.uid()`),
      family_answers: await many(`select jsonb_build_object('profile', v.person_id, 'first_name', ${first.replace("%s", "v.person_id")},
          'who', v.voter, 'answer', v.answer, 'when', v.at) as j from public.family_votes v where v.user_id = auth.uid() order by v.at`),
      membership: await one(`select jsonb_build_object('registered', registered_at, 'plan', plan, 'plan_until', plan_until) as j
          from public.memberships where user_id = auth.uid()`),
    };
  });
  return { ...mine, ...server,
    not_included: "Reports you filed and short notes our team made while helping you are not in this file. Ask us for them at the contact page." };
}

// ── Setu Sathi call-back requests ───────────────────────────────────────────
/** The member's open call-back request time, if any. */
export async function myOpenCallback(uid: string): Promise<string | null> {
  const [r] = await asUser(uid, (q) => q<{ at: string }>(
    `select created_at::text as at from public.callback_requests where user_id = auth.uid() and done_at is null order by created_at desc limit 1`));
  return r?.at ?? null;
}

/** Adds a call-back request (the caller checks the plan and the limit first). False when one is already open. */
export async function addCallback(uid: string): Promise<boolean> {
  return asService(async (q) => {
    const open = await q(`select 1 from public.callback_requests where user_id = $1 and done_at is null`, [uid]);
    if (open.length) return false;
    await q(`insert into public.callback_requests (user_id) values ($1)`, [uid]);
    await q(`insert into public.audit_log (actor_id, action, target_id) values ($1, 'callback.asked', $1)`, [uid]);
    return true;
  });
}

export type CallbackRow = { id: string; user_id: string; ref: number; name: string; managed_by: string; phone: string | null; at: string };

/** Open call-back requests, oldest first. Admin only (the database checks). */
export async function adminCallbacks(uid: string): Promise<CallbackRow[]> {
  return asUser(uid, (q) => q<CallbackRow>(
    `select r.id, r.user_id, p.ref, p.full_name as name, p.managed_by::text as managed_by, c.phone, r.created_at::text as at
       from public.callback_requests r join public.profiles p on p.id = r.user_id
       left join public.profile_contacts c on c.id = r.user_id
      where r.done_at is null and public.is_admin()
      order by r.created_at limit 50`));
}

export async function adminCallbackDone(uid: string, id: string) {
  await asUser(uid, (q) => q(`select public.admin_callback_done($1)`, [id]));
}

// ── Who viewed my profile ───────────────────────────────────────────────────
/** Notes that `viewer` opened `viewed`'s profile. The database decides whether it counts (live profiles,
 *  no block, not the team, not someone who turned it off). Never throws: a page view must not fail on it. */
export async function recordView(viewer: string, viewed: string) {
  try {
    await asService((q) => q(`select public.record_view($1, $2)`, [viewer, viewed]));
  } catch (e) {
    console.error("[views] could not record:", (e as Error).message);
  }
}

export type ViewerCard = Card & { viewed_at: string; has_interest: boolean };

/** Members: who viewed me in the last 30 days, as cards, newest first. Empty for others. */
export async function myViewers(uid: string): Promise<ViewerCard[]> {
  return asUser(uid, (q) => q<ViewerCard>(
    `select c.id, c.first_name as name, c.gender, c.age, c.city, c.state, c.religion, c.profession, c.has_photo, public.is_checked(c.id) as checked,
            c.photo_for_matches, (c.has_photo and public.photo_visible(c.id)) as photo_shown, v.last_at::text as viewed_at,
            exists (select 1 from public.interests i
                     where (i.from_id = auth.uid() and i.to_id = c.id) or (i.to_id = auth.uid() and i.from_id = c.id)) as has_interest
       from public.my_viewers() v join public.profile_cards c on c.id = v.viewer_id
      order by v.last_at desc`));
}

/** How many people viewed me this week. */
export async function myViewCount(uid: string): Promise<number> {
  const [r] = await asUser(uid, (q) => q<{ n: number }>(`select public.my_view_count() as n`));
  return r?.n ?? 0;
}

export async function getHideViews(uid: string): Promise<boolean> {
  const [r] = await asUser(uid, (q) => q<{ h: boolean }>(`select public.my_hide_views() as h`));
  return r?.h ?? false;
}

export async function setHideViews(uid: string, hide: boolean) {
  await asUser(uid, (q) => q(`select public.set_hide_views($1)`, [hide]));
}

/** When this person last viewed my profile (members only; same rules as the Activity list), or null. */
export async function viewedMeAt(uid: string, otherId: string): Promise<string | null> {
  const [r] = await asUser(uid, (q) => q<{ at: string }>(
    `select last_at::text as at from public.my_viewers() where viewer_id = $1`, [otherId]));
  return r?.at ?? null;
}
