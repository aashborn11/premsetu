-- The same rights on every project (Dec 24).
-- Until 2026 Supabase gave anon, authenticated and service_role full rights on every new table by itself, and the
-- migrations before this one were written on top of that. New projects no longer do it (default since May 30, 2026), so
-- on a fresh project the site itself could not read or write its own tables: no sign-up, no plan after a payment, no
-- admin panel. This writes down every right the site uses, so an old-style and a new-style project end up exactly alike
-- (tests/db/round419.test.mjs compares the two; round362 holds the list).
--
-- From here on nothing is given by itself: a migration that adds a table must grant what the site needs, to
-- service_role too.
alter default privileges in schema public revoke all on tables from anon, authenticated, service_role;
alter default privileges in schema public revoke all on sequences from anon, authenticated, service_role;
alter default privileges in schema public revoke all on functions from anon, authenticated, service_role;

-- ── The server (service_role) ────────────────────────────────────────────────
grant select, insert, update, delete on all tables in schema public to service_role;
revoke update on all sequences in schema public from service_role;
grant usage, select on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
revoke truncate, references, trigger on all tables in schema public from service_role;
-- The team's list is read through the admin functions only, and the public cards are never written to.
revoke all on public.team_people from service_role;
revoke insert, update, delete on public.profile_cards from service_role;

-- ── Visitors: the public cards, nothing else ─────────────────────────────────
revoke all on all sequences in schema public from anon, authenticated;
grant select on public.profile_cards to anon, authenticated;

-- ── Members: row rules decide which rows; these are the tables they apply to ─
-- (Tables with column rights, such as profiles, interests and email_prefs, have theirs from earlier migrations.)
grant select on public.admin_users, public.astro_readings, public.astro_usage, public.audit_log, public.callback_requests,
  public.email_prefs, public.family_links, public.family_votes, public.memberships, public.payments, public.review_replies to authenticated;
grant select, delete on public.blocks, public.interests, public.profile_photos, public.reports, public.shortlist to authenticated;
grant select, insert, update, delete on public.birth_details, public.partner_prefs, public.profile_contacts to authenticated;
-- No select on profiles as a whole: members read it column by column (20261231000012).
grant insert, update, delete on public.profiles to authenticated;

-- ── Helper functions ─────────────────────────────────────────────────────────
-- Each answers about the caller only, or public facts. Postgres lets everyone call a new function, but a project can be
-- set not to, so they are named here too. The team's functions are granted where they are made.
grant execute on function public.age_of(uuid), public.dob_of(uuid), public.profile_meta(uuid), public.may_ask_about(uuid), public.is_admin(uuid),
  public.is_member(uuid), public.is_registered(uuid), public.is_featured(uuid), public.is_blocked(uuid, uuid), public.is_matched(uuid, uuid),
  public.interest_limit(uuid), public.interests_sent_today(uuid), public.has_contact(text), public.plan_rank(text), public.prompts_ok(jsonb)
  to anon, authenticated;
grant execute on function public.active_days(uuid), public.photo_visible(uuid), public.touch_active(), public.interest_resent(uuid) to authenticated;

-- Postgres 17 has one more table right (maintenance commands); nobody outside needs it.
do $$
begin
  if current_setting('server_version_num')::int >= 170000 then
    execute 'revoke maintain on all tables in schema public from anon, authenticated, service_role';
  end if;
end $$;
