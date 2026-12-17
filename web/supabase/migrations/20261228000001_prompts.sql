-- Round 30: profile prompts. Up to 3 short answers to fixed questions ("A perfect Sunday for me…").
-- On profiles, so RLS, the export and review all apply as for "about": any change to a live
-- profile sends it back to review (profiles_guard compares the whole row).

create or replace function public.prompts_ok(p jsonb) returns boolean
language sql immutable as $$
  select case
    when jsonb_typeof(p) <> 'array' then false
    when jsonb_array_length(p) > 3 then false
    else not exists (
      select 1 from jsonb_array_elements(p) e
      where case
        when jsonb_typeof(e) <> 'object' then true
        when (select count(*) from jsonb_object_keys(e)) <> 2 then true
        when jsonb_typeof(e -> 'q') is distinct from 'string' or jsonb_typeof(e -> 'a') is distinct from 'string' then true
        when (e ->> 'q') not in ('sunday', 'family', 'values', 'food', 'laugh', 'looking') then true
        else char_length(e ->> 'a') not between 1 and 200
      end
    ) and (select count(distinct e ->> 'q') from jsonb_array_elements(p) e) = jsonb_array_length(p)
  end
$$;

alter table public.profiles
  add column prompts jsonb not null default '[]'::jsonb
  constraint profiles_prompts_ok check (public.prompts_ok(prompts));
