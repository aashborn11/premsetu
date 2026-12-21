-- "Active today / this week" is shown to members on profiles they can see. The helper answered for any
-- profile id, including people who blocked the asker and profiles not live yet. Now it answers only for
-- yourself, or for a live profile that has not blocked you (or that you have not blocked).
create or replace function public.active_days(pid uuid) returns int
language sql stable security definer set search_path = public as $$
  select case
           when (pid = auth.uid()
                 or (public.is_member()
                     and exists (select 1 from public.profiles p where p.id = pid and p.status = 'approved')
                     and not public.is_blocked(auth.uid(), pid)))
            and current_date - a.last_active <= 14
           then current_date - a.last_active
         end
    from public.activity a where a.id = pid;
$$;
