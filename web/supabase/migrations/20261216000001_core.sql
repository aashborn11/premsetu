-- PremSetu v2 — core schema.
-- Rules (see web/CLAUDE.md):
--   * RLS is ON for every table, with explicit policies, in the same migration.
--   * Money, membership and moderation status are written by the server only
--     (service role or SECURITY DEFINER functions), never by the browser.
--   * Contact details live in their own table and are shown only to the owner,
--     admins, and members who have a mutual match with that person.

create extension if not exists pgcrypto;

-- ── Types ────────────────────────────────────────────────────────────────────
create type public.gender as enum ('male', 'female');
create type public.marital_status as enum ('never_married', 'divorced', 'widowed', 'awaiting_divorce');
create type public.diet as enum ('veg', 'non_veg', 'eggetarian', 'vegan');
create type public.family_type as enum ('nuclear', 'joint');
create type public.manglik as enum ('yes', 'no', 'dont_know');
create type public.profile_status as enum ('draft', 'pending_review', 'approved', 'hidden');
create type public.interest_status as enum ('pending', 'accepted', 'declined');
create type public.payment_status as enum ('created', 'paid', 'failed');

-- ── Helpers ──────────────────────────────────────────────────────────────────
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ── Admins ───────────────────────────────────────────────────────────────────
-- Admin access is decided here, server-side. Rows are added by hand in SQL.
create table public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;
create policy admin_users_self_read on public.admin_users
  for select to authenticated using (user_id = auth.uid());

create or replace function public.is_admin(uid uuid default auth.uid()) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users where user_id = uid);
$$;

-- ── Profiles ─────────────────────────────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 80),
  gender public.gender not null,
  seeking public.gender not null,
  date_of_birth date not null,
  religion text check (char_length(religion) <= 40),
  community text check (char_length(community) <= 60),
  mother_tongue text check (char_length(mother_tongue) <= 40),
  city text check (char_length(city) <= 60),
  state text check (char_length(state) <= 60),
  education text check (char_length(education) <= 80),
  profession text check (char_length(profession) <= 80),
  annual_income_lakh int check (annual_income_lakh between 0 and 10000),
  height_cm int check (height_cm between 120 and 230),
  marital_status public.marital_status not null default 'never_married',
  diet public.diet,
  family_type public.family_type,
  manglik public.manglik,
  about text check (char_length(about) <= 1200),
  photo_path text,
  -- Server-owned columns (the browser can never set these; see trigger below).
  status public.profile_status not null default 'draft',
  is_member boolean not null default false,
  member_since timestamptz,
  consent_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Legal minimum age to marry in India: 21 for men, 18 for women.
  constraint profiles_legal_age check (
    date_of_birth <= (current_date - case gender when 'male' then interval '21 years'
                                               else interval '18 years' end)
  )
);
create index profiles_browse_idx on public.profiles (status, gender, date_of_birth);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Users may edit their own profile, but never the server-owned columns.
-- Any edit to a live profile sends it back for review.
-- Runs as the caller (not SECURITY DEFINER) so current_user tells us who is
-- writing: browser requests run as anon/authenticated; the service role and
-- SECURITY DEFINER functions (complete_payment) run as other roles and pass.
create or replace function public.profiles_guard() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user not in ('anon', 'authenticated') or public.is_admin() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.status := 'draft';
    new.is_member := false;
    new.member_since := null;
    return new;
  end if;
  new.is_member := old.is_member;
  new.member_since := old.member_since;
  new.consent_at := old.consent_at;
  new.created_at := old.created_at;
  -- Owner may move draft -> pending_review (submit) or hide/unhide; nothing else.
  if new.status is distinct from old.status then
    if not (
      (old.status = 'draft' and new.status = 'pending_review') or
      (old.status in ('approved', 'pending_review') and new.status = 'hidden') or
      (old.status = 'hidden' and new.status = 'pending_review')
    ) then
      new.status := old.status;
    end if;
  elsif old.status = 'approved' and row(new.*) is distinct from row(old.*) then
    -- A real change to a live profile goes back to the review queue.
    -- (Fires before profiles_updated_at, so updated_at is still unchanged here.)
    new.status := 'pending_review';
  end if;
  return new;
end $$;
create trigger profiles_guard before insert or update on public.profiles
  for each row execute function public.profiles_guard();

create or replace function public.is_member(uid uuid default auth.uid()) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_member from public.profiles where id = uid), false);
$$;

alter table public.profiles enable row level security;
-- Owner: full row. Members: full rows of approved profiles. Admins: everything.
create policy profiles_owner_read on public.profiles
  for select to authenticated using (id = auth.uid());
create policy profiles_member_read on public.profiles
  for select to authenticated using (status = 'approved' and public.is_member());
create policy profiles_admin_read on public.profiles
  for select to authenticated using (public.is_admin());
create policy profiles_owner_insert on public.profiles
  for insert to authenticated with check (id = auth.uid());
create policy profiles_owner_update on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_admin_update on public.profiles
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Public card: the few fields anyone may see (including signed-out visitors).
-- Age, never the date of birth. City, never the address. First name only.
create or replace view public.profile_cards with (security_barrier = true) as
  select p.id,
         split_part(p.full_name, ' ', 1) as first_name,
         p.gender,
         date_part('year', age(p.date_of_birth))::int as age,
         p.city,
         p.state,
         p.religion,
         p.profession,
         p.photo_path is not null as has_photo
    from public.profiles p
   where p.status = 'approved';
grant select on public.profile_cards to anon, authenticated;

-- ── Contact details (separate so they can be locked down on their own) ──────
create table public.profile_contacts (
  id uuid primary key references public.profiles (id) on delete cascade,
  phone text not null check (phone ~ '^\+?[0-9]{10,15}$'),
  updated_at timestamptz not null default now()
);
create trigger profile_contacts_updated_at before update on public.profile_contacts
  for each row execute function public.set_updated_at();

-- ── Interests and matches ────────────────────────────────────────────────────
create table public.interests (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references public.profiles (id) on delete cascade,
  to_id uuid not null references public.profiles (id) on delete cascade,
  status public.interest_status not null default 'pending',
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  unique (from_id, to_id),
  check (from_id <> to_id)
);
create index interests_to_idx on public.interests (to_id, status);

create or replace function public.is_matched(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.interests
     where status = 'accepted'
       and ((from_id = a and to_id = b) or (from_id = b and to_id = a))
  );
$$;

alter table public.interests enable row level security;
create policy interests_party_read on public.interests
  for select to authenticated
  using (from_id = auth.uid() or to_id = auth.uid() or public.is_admin());
-- Only members may send interest, only to approved profiles of the gender they seek.
create policy interests_member_send on public.interests
  for insert to authenticated
  with check (
    from_id = auth.uid()
    and status = 'pending'
    and public.is_member()
    and exists (
      select 1 from public.profiles me, public.profiles them
       where me.id = auth.uid() and them.id = to_id
         and them.status = 'approved' and them.gender = me.seeking
    )
  );
-- Only the receiver answers; the sender may withdraw (delete) a pending one.
create policy interests_receiver_answer on public.interests
  for update to authenticated
  using (to_id = auth.uid() and status = 'pending')
  with check (to_id = auth.uid() and status in ('accepted', 'declined'));
create policy interests_sender_withdraw on public.interests
  for delete to authenticated using (from_id = auth.uid() and status = 'pending');

alter table public.profile_contacts enable row level security;
create policy contacts_owner on public.profile_contacts
  for all to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy contacts_matched_member_read on public.profile_contacts
  for select to authenticated
  using (public.is_member() and public.is_matched(auth.uid(), id));
create policy contacts_admin_read on public.profile_contacts
  for select to authenticated using (public.is_admin());

-- ── Blocks and reports (safety) ──────────────────────────────────────────────
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reported_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (char_length(reason) between 3 and 500),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
alter table public.reports enable row level security;
create policy reports_insert_own on public.reports
  for insert to authenticated with check (reporter_id = auth.uid() and reporter_id <> reported_id);
create policy reports_admin on public.reports
  for select to authenticated using (public.is_admin());

-- ── Payments (written by the server only) ────────────────────────────────────
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  -- Kept when an account is deleted (needed for accounts and tax); the link is cleared.
  user_id uuid references public.profiles (id) on delete set null,
  provider text not null,
  provider_order_id text not null unique,
  amount_paise int not null check (amount_paise > 0),
  status public.payment_status not null default 'created',
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
alter table public.payments enable row level security;
create policy payments_owner_read on public.payments
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
-- No insert/update/delete policy: only the service role writes payments.

-- ── Audit log (append-only) ──────────────────────────────────────────────────
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  target_id uuid,
  detail jsonb not null default '{}'::jsonb,
  at timestamptz not null default now()
);
alter table public.audit_log enable row level security;
create policy audit_admin_read on public.audit_log
  for select to authenticated using (public.is_admin());
-- No update/delete policy for anyone. Inserts come from the functions below.

-- ── Server-side actions ──────────────────────────────────────────────────────
-- Mark a payment paid and make the user a member. Called by the payment
-- webhook (service role) after the gateway signature has been verified.
create or replace function public.complete_payment(p_order_id text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid;
begin
  update public.payments
     set status = 'paid', paid_at = now()
   where provider_order_id = p_order_id and status <> 'paid'
   returning user_id into v_user;
  if v_user is null then
    return null; -- unknown order, or already paid (webhooks repeat)
  end if;
  update public.profiles
     set is_member = true, member_since = coalesce(member_since, now())
   where id = v_user;
  insert into public.audit_log (actor_id, action, target_id, detail)
  values (null, 'payment.completed', v_user, jsonb_build_object('order', p_order_id));
  return v_user;
end $$;
revoke all on function public.complete_payment(text) from public, anon, authenticated;

-- Admin approves or hides a profile. Logged.
create or replace function public.admin_set_profile_status(p_id uuid, p_status public.profile_status, p_note text default null)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  update public.profiles set status = p_status where id = p_id;
  insert into public.audit_log (actor_id, action, target_id, detail)
  values (auth.uid(), 'profile.status', p_id, jsonb_build_object('status', p_status, 'note', p_note));
end $$;
revoke all on function public.admin_set_profile_status(uuid, public.profile_status, text) from public, anon;
grant execute on function public.admin_set_profile_status(uuid, public.profile_status, text) to authenticated;

-- ── Photo storage: private bucket, one folder per user ───────────────────────
insert into storage.buckets (id, name, public)
values ('photos', 'photos', false)
on conflict (id) do nothing;

create policy photos_owner_write on storage.objects
  for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy photos_owner_update on storage.objects
  for update to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy photos_owner_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy photos_owner_read on storage.objects
  for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
-- Other people's photos are served through short-lived signed URLs made on the server.
