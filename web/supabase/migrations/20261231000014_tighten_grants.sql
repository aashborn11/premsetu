-- Defence in depth (Dec 21). Row security already hides every row these roles should not see, but the
-- table-level rights were still Supabase's defaults (everything). This takes away what the app never
-- uses, so one future policy mistake cannot open a table on its own.
--  * No caller may TRUNCATE (row security does not apply to it), or add triggers or foreign keys.
--  * Visitors get nothing on private tables; they only read the public cards view.
--  * Members cannot write the admin list, the audit log or payments directly: the server and the
--    checked database functions do that.
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;
revoke all on public.admin_users, public.audit_log, public.blocks, public.interests, public.partner_prefs,
  public.payments, public.profile_contacts, public.reports, public.shortlist from anon;
revoke insert, update, delete on public.profiles from anon;
revoke insert, update, delete on public.admin_users, public.audit_log, public.payments from authenticated;
-- Tables added later start without these rights too.
alter default privileges in schema public revoke truncate, references, trigger on tables from anon, authenticated;
