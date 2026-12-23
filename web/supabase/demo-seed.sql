-- Demo site only: lib/demo-db.ts runs this after seed.sql when DATABASE_URL=pglite.
-- Not used by local mode, the tests or Supabase. It gives the one-tap sample accounts an interest
-- waiting for their answer, so visitors see the Accept / Not now moment, the heart of the app.
-- Senders are members (only members can send interest), and the notes follow the same rules as real ones.
update public.profiles set is_member = true, member_since = now() - interval '9 days'
  where id in ('00000000-0000-4000-8000-000000002004', '00000000-0000-4000-8000-000000001005', '00000000-0000-4000-8000-000000002005');
-- (Not Priya or Karan: the e2e suite pays for membership as them, so they must start as non-members.)

-- Phone numbers for the senders (every real account has one from sign-up), so accepting shows Call / WhatsApp.
insert into public.profile_contacts (id, phone) values
  ('00000000-0000-4000-8000-000000002004', '+919876500014'),
  ('00000000-0000-4000-8000-000000001005', '+919876500005'),
  ('00000000-0000-4000-8000-000000002005', '+919876500015')
on conflict (id) do nothing;

insert into public.interests (from_id, to_id, status, note, created_at) values
  -- Harleen → Rohan
  ('00000000-0000-4000-8000-000000002004', '00000000-0000-4000-8000-000000001001', 'pending',
   'Namaste Rohan, my parents and I liked how close you are to your family. We would be happy to talk.', now() - interval '5 hours'),
  -- Joseph → Aditi
  ('00000000-0000-4000-8000-000000001005', '00000000-0000-4000-8000-000000002001', 'pending',
   'Hello Aditi, long family breakfasts sound perfect to me too. Would your family like to talk?', now() - interval '1 day'),
  -- Sana → Arjun (Arjun is not a member: he sees the interest and what membership adds)
  ('00000000-0000-4000-8000-000000002005', '00000000-0000-4000-8000-000000001002', 'pending',
   'Hi Arjun, I liked that you work with your father. Family business people understand family.', now() - interval '3 hours');

-- Illustrated portraits for the sample people (fictional, so never a real face). The files ship in
-- supabase/demo-photos/<id>.webp and lib/photos.ts serves them in demo mode only. They go through the
-- same photo rules as real photos: visitors and non-members see the locked card, members see them.
update public.profiles set photo_path = id::text || '/main-1.webp'
  where id::text like '00000000-0000-4000-8000-00000000%' and id <> '00000000-0000-4000-8000-0000000000a1';

-- Family details for a few sample people (fictional), so the demo shows the Family part of a profile and biodata.
update public.profiles set father_work = 'Retired bank officer', mother_work = 'Homemaker', brothers = 1, sisters = 0
 where id = '00000000-0000-4000-8000-000000002001';
update public.profiles set father_work = 'Runs a hardware shop', mother_work = 'School teacher', brothers = 0, sisters = 1
 where id = '00000000-0000-4000-8000-000000001001';
update public.profiles set father_work = 'Doctor', mother_work = 'Doctor', brothers = 0, sisters = 0
 where id = '00000000-0000-4000-8000-000000002002';

-- Their own words and family for the rest of the sample people, so no profile or card on the demo is half empty.
update public.profiles p set prompts = v.prompts::jsonb, father_work = v.father, mother_work = v.mother, brothers = v.b, sisters = v.s
  from (values
    ('00000000-0000-4000-8000-000000002003', '[{"q":"sunday","a":"Fort Kochi before the crowds, with one very strong coffee."},{"q":"looking","a":"Someone who tells me the truth and then makes me laugh about it."}]', 'Marine engineer', 'Nurse', 0, 1),
    ('00000000-0000-4000-8000-000000002004', '[{"q":"values","a":"Say what you mean. Then stay for dinner."},{"q":"family","a":"Four generations, one veranda, and everyone has an opinion."}]', 'Farmer', 'School principal', 2, 0),
    ('00000000-0000-4000-8000-000000002005', '[{"q":"laugh","a":"My father giving directions by shops that closed in 1998."},{"q":"food","a":"Biryani, obviously. I am from Hyderabad."}]', 'Civil engineer', 'Homemaker', 1, 1),
    ('00000000-0000-4000-8000-000000001003', '[{"q":"sunday","a":"A long drive with no plan and good parathas on the way."}]', 'Transport business', 'Homemaker', 1, 0),
    ('00000000-0000-4000-8000-000000001004', '[{"q":"values","a":"Being on time for the people who wait for you."}]', 'Retired teacher', 'Homemaker', 2, 1),
    ('00000000-0000-4000-8000-000000001005', '[{"q":"laugh","a":"My students explaining why the homework is late."},{"q":"looking","a":"Someone calm, who also believes in second chances."}]', 'Retired postmaster', 'Teacher', 1, 1)
  ) as v(id, prompts, father, mother, b, s)
 where p.id = v.id::uuid;

-- Meera's profile was read by the team and sent back, so the demo shows how that looks (log in as meera@premsetu.test).
insert into public.review_replies (user_id, reasons, message, at) values
  ('00000000-0000-4000-8000-000000002006', '{photo_face,about}', 'Hello Meera ji, we liked your first line. Two or three more lines about your family and work will help people know you.', now());
