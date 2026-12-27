# ▶ Launch the demo on Vercel: what's left for you (updated 18 Dec 2026, after Round 101)

Everything else is in the repo (`web/vercel.json`: Next.js, `npm ci`, `next build`, output `.next`, Mumbai region;
Node 24 from `package.json`). **The demo needs no environment variables**: on Vercel, with no `DATABASE_URL`, the
app runs the demo by itself (sample profiles in memory, one-tap sample logins, demo notice, no emails, test payments).

1. **vercel.com → Add New… → Project → Import** `aashborn11/premsetu`.
2. On the import screen, **Root Directory → Edit → `web`**. Leave Framework, Build, Output and Install as they are
   (they come from `web/vercel.json`). **Environment Variables: none.** Press **Deploy**.
   - The first build uses `main`, which has no `web/` folder, so it fails. That's expected; go to step 3.
3. **Settings → Git → Production Branch = `rebuild/next-supabase`** → Save.
4. **Deployments → Create Deployment** (top right) → branch `rebuild/next-supabase` → Create. (Or tell me and I push
   a commit to the branch; that deploys it too.) When it's green, open the `….vercel.app` link.

Already have the old `premsetu-web` project? Then only: Settings → Build and Deployment → Root Directory `web`,
and turn **off** any Output Directory / Framework override there (vercel.json sets them); then steps 3–4.

Optional: `SESSION_SECRET` (any 40+ random characters) if you'd rather not use the public demo one; `SITE_URL` once
you have a custom domain (otherwise the Vercel address is used for links and share previews).

Good to know about the demo: its database lives in the server's memory. It resets whenever Vercel starts a fresh
server (after some idle time or a redeploy), and if Vercel ever runs two servers at once, a new sign-up may not be
seen on the other one. The sample accounts always work. For real members you need Supabase ("Needs you" below).

---

# PremSetu v2: rebuild report (16 Dec 2026)

## What changed and why
| v1 | v2 | Why (lesson from BeyondWay / Guild Press) |
|---|---|---|
| React SPA + Express + MongoDB (cluster now deleted) | One Next.js app + Postgres | One thing to deploy; the old database is gone anyway |
| Access rules in Express route code | Row-level security in the database, tested | A missed check in code can no longer leak a profile or a phone number |
| "I have paid" button sets membership | Gateway adapter; membership only after a signed webhook or server-side order check | Nobody can grant themselves membership |
| Phone visible to every paid member | Phone visible only to a mutual match | Privacy; fewer scam calls |
| Profiles live immediately | Every profile and every edit is checked by the team | Trust; fake profiles are the main risk in matrimony |
| Age 18+ for all | 21+ men, 18+ women (legal age to marry), enforced in DB | Law |
| Photos on public Cloudinary URLs | Private storage, served only to allowed viewers | Photos of women are the most misused data |
| Admin = a flag | Admin table + two-step sign-in + append-only audit log | Admin accounts are the biggest target |
| Festive, gold, shimmer | Calm, light, plain, WCAG AA | Your choice: facts first |
| 8-step wizard | One page with clear sections | Fewer drop-offs, easier to fix one field |

## Checks
- Typecheck, lint, production build: clean (22 routes).
- Database rules: **16/16** (`npm run test:db`).
- Unit: **8/8** (`npm test`).
- End to end in Chrome: **18/18** (`npm run test:e2e`): sign-up, age refusal, contact-in-bio refusal,
  photo, review, admin approval + audit, test payment, forged webhook refused, interest, match,
  phone shown only after match, no sideways scroll at 375 px, account deletion.

## Bug found and fixed during testing
After a failed save, React 19 reset dropdowns (religion, state, date of birth) to blank while
text fields kept their values. Fixed with `useFormKey` on both forms.

## Not done / needs you
1. **Supabase project**: the free plan allows 2 active projects and both are in use. Free one
   (pause or delete one) or upgrade; then I can connect it in about 15 minutes.
2. **Cashfree**: create the merchant account and finish KYC (needs the legal pages, which are ready).
3. **Deploy**: a new Vercel project for `premsetu/web`. Until then, v1 on `main` stays as it is,
   and it is broken because its database no longer exists.
4. **Lawyer review** of the updated Terms, Privacy and Refund pages.
5. Not carried over on purpose: chat (was switched off), the help bot, horoscope fields.

---

# Round 2: safety, shortlist, polish (17 Dec 2026)

## New for members and visitors
- **Block**: from any profile (members and non-members). The two people disappear from each other
  everywhere (browse, cards, profile, phone, interests), and any interest or match ends. Unblock under
  Account and privacy. Enforced in the database, both directions.
- **Shortlist**: “Save to shortlist” on any profile you can see; your list at *My PremSetu → Your shortlist*.
  Private to you.
- **More filters** on Browse: with a photo, youngest first; and for members, marital status, diet, mother tongue.
- **Header badge** showing interests waiting for your answer.
- **After paying**, a clear “you are now a member” notice. **Profile-complete meter** while a profile is a draft.
- Phone numbers are shown as `+91 98765 00001`.
- A notice when an interest can't be sent (see the limit below).

## Admin
- Reports can be **dismissed** or the profile **hidden** in one click, with a note. Both are logged.
  Repeat reports from the same person are merged; the admin sees how many open reports a profile has.

## Safety rules added in the database (migration `20261217000001_safety_shortlist.sql`)
- Blocking (above); a member can send at most **20 interests a day** (stops spam).
- One open report per person per profile; only admins resolve reports, through a logged function.

## Polish
- Text links are underlined again (Tailwind's reset had removed it; colour alone isn't enough, WCAG 1.4.1).
- Admin audit log can be scrolled by keyboard. Fixed a broken favicon link.
- Share image for WhatsApp and social links, `robots.txt` (profiles never offered to search engines), `sitemap.xml`.
- Loading outline on Browse. (Kept off profile pages on purpose: a site-wide one made missing
  profiles answer 200 instead of 404.)
- The local launcher now applies new migrations to an existing local database.

## Checks
- Database rules **24/24** (8 new), unit **8/8**, end to end **23/23**, including an **axe accessibility
  scan of 11 pages** with no serious or critical issues. Typecheck, lint, build clean.

---

# Round 3: partner preferences and "created by" (18 Dec 2026)

## New
- **What you are looking for** (*My PremSetu → Set preferences*): age range, religions, marital status, states.
  Private to the person; changing it never sends a live profile back to review (it lives in its own table).
- **Suggested for you** on My PremSetu: up to six people who fit the preferences and with whom there is no
  interest yet, photos first. Members get marital status matching too.
- **Profile created by**: Myself / a parent / a brother or sister / a relative / a friend, asked at sign-up and
  editable. Profiles made by family say so (“Profile created by her parent”), which is normal and expected in
  Indian matrimony and builds trust.
- Sign-up wording: “Full name of the person getting married”, with a note that family may make the profile
  with the person's agreement.

## Database (migration `20261218000001_preferences.sql`)
- `partner_prefs` table, owner-only RLS, checks 18–80 and lower ≤ upper. `managed_by` column on profiles.

## Checks
- Database rules **29/29** (5 new), unit **8/8**, end to end **25/25** (axe scan now 12 pages). Build clean.

---

# Round 4: हिंदी (Hindi) (18 Dec 2026)

## New
- **हिंदी / English switch** in the header (desktop and phone). One tap reloads the same page in the other
  language and remembers the choice for a year (a cookie, no account needed).
- In Hindi: header, footer, **home page** (with a new FAQ: “Can my parents make the profile?”), **browse and
  all its filters**, **sign-up**, **log in**, **membership and payment page**. Everyday spoken Hindi, not formal.
- The page's language is set properly (`<html lang="hi-IN">`), so screen readers read Hindi in a Hindi voice.
  Devanagari system fonts (Nirmala UI on Windows, Noto on Android) and a little more line spacing for Hindi.
- Legal pages stay in English (they are the binding text); the Hindi footer says so.

## Still English in Hindi mode (next rounds)
- My PremSetu, profile pages, edit profile, preferences, admin, and form error messages.

## Checks
- Unit **10/10** (new: every Hindi line exists and has the same `{placeholders}` as English),
  database **29/29**, end to end **26/26** (new: switch to Hindi, stay on the same filtered page, switch back).

---

# Round 5: phone check (18 Dec 2026)

- Checked home, browse, membership, My PremSetu, a profile and preferences at phone width (375 px):
  no page scrolls sideways.
- My PremSetu: “Your profile” no longer wraps; Edit and View become two half-width buttons on phones.
- Profile page: “Report this profile” and “Block …” are now 44 px tall to tap (were about 20 px).
- End to end **26/26**.

---

# Round 6: the rest of Hindi (17 Dec 2026)

## Now in Hindi too
- **My PremSetu**: profile status, suggestions, matches, interest received and sent, membership box.
- **Profile pages**: every detail label, answers such as marital status, diet, family and manglik,
  height (“5 फ़ुट 5 इंच”), income (“₹22 लाख सालाना”), “profile created by her parent”, interest buttons,
  shortlist, report and block.
- **Edit profile** and the photo form, **preferences**, **shortlist**, **account and privacy** (including delete).
- **Every form error and success message** (wrong password, password rules, phone, legal age, photo size,
  “please remove phone numbers from About”, and so on). A unit test reads the code and fails if any
  message is added without a Hindi version.
- Religion names in lists and filters, and the month names in the date-of-birth picker.

## Stays English on purpose
- What people type themselves (name, city, job, education, About). Stored values stay English, so
  search and filters work the same in both languages.
- State names (as written on official forms) and the legal pages.
- Admin pages: used only by the PremSetu team.

## Checks
- Unit **12/12** (new: every message has Hindi; Hindi height and “created by” wording),
  database **29/29**, end to end **27/27** (new: log in with a wrong password in Hindi, then check
  My PremSetu, a profile, edit profile and preferences are in Hindi). Typecheck, lint and build clean.
- Screenshot: `shots/10-hindi-profile.png`.

---

# Round 7: login limit, Hindi tab titles, admin search (17 Dec 2026)

## Safety
- **Wrong-password limit.** After 5 wrong passwords for one email in 15 minutes, that email cannot log in
  (the password is not even checked) until 15 minutes pass. A right password clears the count. This stops
  someone guessing a member's password. Works in local and Supabase mode, on top of Supabase's own limits.
- The database stores only a fingerprint (SHA-256) of the email, never the address, and visitors and
  members cannot read or touch the table (migration `20261219000001_login_limit.sql`).
- The message is in Hindi too: “कई बार ग़लत पासवर्ड डाला गया। 15 मिनट रुककर फिर कोशिश करें।”

## Hindi
- Browser tab titles follow the language (“मेरा प्रेमसेतु · PremSetu”, “अपनी प्रोफ़ाइल बदलें”, …).

## Admin
- **Find a profile** at the top of Admin: search by name, city, phone digits (any format, e.g. “98765 00011”)
  or profile id. Each result shows status, membership, open reports and phone, with “Make live” and “Hide”
  buttons (both logged in the audit log like every admin action).

## Checks
- Database **31/31** (new: the 5-try lock, the 15-minute window, a right password clears it, and nobody
  but the server can read or call it), unit **12/12**, end to end **29/29** (new: admin search by name and
  phone, “%%” matches nobody, 5 wrong passwords lock the login, Hindi tab title). Typecheck, lint, build clean.

---

# Round 8: security fix in interests, and a note with an interest (17 Dec 2026)

## Security fix (important)
- **Found and fixed:** the database let the *receiver* of an interest change any column of that interest,
  as long as it stayed addressed to them. Through the Supabase API (not through our pages) someone could
  change who it came from and mark it accepted, faking a match with any person and reading their phone
  number. A sender could also backdate an interest to get past the 20-a-day limit.
- Fix (migration `20261220000001_interest_columns.sql`): people may now write only the columns the app
  uses: sending sets `to` and `note`, answering sets `status` and the answer time. Everything else is
  refused by the database. Three new database tests try each attack and must fail.
- Our own pages never did this, so no data was affected. The fix matters before going live on Supabase.

## New: a short note with an interest
- Members can add an optional note (up to 300 letters) when sending interest, e.g. “Our families are both
  from Jaipur.” The receiver sees it on My PremSetu and on the profile. Only the two of them can read it.
- Phone numbers, emails and handles are refused in the note, the same rule as in “About”. In Hindi too.

## Checks
- Database **34/34**, unit **12/12**, end to end **29/29** (the interest test now tries a note with a phone
  number (refused), sends a clean note, and checks the receiver sees it). Typecheck, lint, build clean.

---

# Round 9: security audit of everything people can write (17 Dec 2026)

After round 8's finding, every table a signed-in person can write to was checked for the same kind of gap.

## Fixed
- **Photos (serious):** a person could point their profile's photo at someone else's file. That other
  person's private photo would then show as theirs, and pressing “Remove photo” would **delete** the other
  person's file. Now the database only accepts a photo inside the profile's own folder, and the app checks
  again before showing or deleting any file (migration `20261221000001_photo_path_owner.sql`).
- **Reports:** could be filed already marked “resolved”, so the admin never saw them. Now only the
  reporter, the profile and the reason can be written.
- **Blocks:** could be quietly moved to a different person. Now a block can only be added or removed.
- **Shortlist:** insert-only, same treatment.
- Rule for the future, in CLAUDE.md: row-level security checks *rows*, not *columns*; every table people
  write to gets column-level grants for exactly what the app writes.

## Checked, no change needed
- Own profile: status, membership and dates are already guarded by a trigger; legal age by a check.
- Phone numbers, preferences: rows are tied to the owner's id both ways.
- Payments and the audit log: written only by the server.

## Checks
- Database **36/36** (new: photo outside own folder refused; pre-resolved report refused; block cannot be
  moved; unblock still works), unit **12/12**, end to end **29/29**. Typecheck, lint, build clean.

---

# Render crash, 16 Dec 2026 around 9:03 PM (investigated 17 Dec)

The server on Render (`premsetu.onrender.com`) is the **old v1 app** (Express + MongoDB), deployed from `main`.

## Cause
1. **The database no longer exists.** The v1 server connects to the MongoDB Atlas cluster
   `premsetu.jqtgpki.mongodb.net`. That name now gives "non-existent domain" in DNS: the cluster was deleted.
2. **The server then hangs instead of stopping.** In `server/index.js`, if the database connection fails the
   code only logs `MongoDB connection failed: querySrv ENOTFOUND …` and does nothing else. It never opens its
   port and never exits. Render's free plan sleeps the service when idle; the next visit wakes it, the start
   fails as above, Render waits for a port that never opens, and marks the instance as failed. Every request
   in between hangs (on 17 Dec, `/api/health` gave no answer in 150 seconds).
3. It was **not a deploy**: nothing has been pushed to `main` since 12 June. 9:03 PM is most likely the moment a
   visit (or Render's own restart) woke the sleeping service. I could not open Render's logs or dashboard from
   here, so the exact trigger at 9:03 is inferred, not read from the log.

Reproduced on the laptop with the same settings: the process stays alive, prints that one line, and port
5099 never answers.

## Fix
- **Done (on this branch only):** `server/index.js` now exits with code 1 when the database cannot be reached,
  so Render shows a clear "exited with status 1" and the log line, instead of a silent hang. Checked locally:
  it prints the error and exits 1. This is not on `main`, so it is not deployed (as asked).
- **This does not bring v1 back.** Without a database v1 cannot work. Choose one (needs you):
  - **Recommended:** suspend the Render service (Render dashboard → premsetu → Settings → Suspend) and launch
    v2 (`premsetu/web`) on Vercel + Supabase when the Supabase slot and Cashfree are ready. v1's data is gone anyway.
  - Or create a new Atlas cluster, put its address in Render's `MONGO_URI`, and redeploy. v1 would start empty.

---

# Round 10: helpful empty states (17 Dec 2026)

Every box that can be empty now says what will appear there, **why** it is empty for this person, and the one
next step, with a quiet icon (new `components/empty-state.tsx`). In English and Hindi.

## Browse with no results
- Instead of "No one matches", it offers to **take away one filter, with how many people each would show**:
  “Any state (7)”, “Any age (1)”, “Any religion (3)”… Each count is real (the same query, one filter less),
  and only filters that would actually help are offered. If no single filter helps: “Clear all filters (5)”.
- If nothing at all is live yet: “Our team checks every new profile before it appears here.”
- **Bug fixed:** a page number past the end (e.g. `?page=99`) used to say “No one matches these filters”.
  It now says “This page is empty” with a link to page 1.

## My PremSetu
- **Interest received, none yet:** the reason depends on the person: a draft (“nobody can see your profile until
  it is finished and approved” + *Finish your profile*), waiting for review, hidden, live without a photo
  (*Add a photo*), or live with a photo (“it can take a few days; you can also send interest first”).
- **Matches, none yet:** if interest is waiting, a button jumps to it (“Answer 2 interests waiting for you”).
- **Interest sent, none yet:** members get *Browse profiles*; non-members are told it comes with membership.
- **Suggested for you, nobody new:** *Widen preferences* or *Browse everyone*.
- **Shortlist** and **blocked list** empty states in the same style. Admin: “Empty.” → “No admin actions yet.”

## Checks
- End to end **31/31** (new: empty My PremSetu explains the review; no-results page offers “Any mother tongue (n)”
  and clicking it really shows n people; `?page=99` says the page is empty; axe now also scans the no-results
  page and the shortlist). Database **36/36**, unit **12/12**, typecheck, lint, build clean.
- Screenshot: `shots/11-browse-empty.png`.

---

# Round 11: photos on suggestion cards (17 Dec 2026)

- **“Suggested for you” is now photo first**: a tall 4:5 photo with name, age, place and a line of facts under it,
  three across on a computer and two on a phone, the way people actually look at matrimony profiles.
- Three honest states for the picture:
  - **Members** see the photo (still served only through `/api/photo`, which asks the database first).
  - **Non-members**, when the person has a photo: their initials and a 🔒 “Photo for members” label. The page never
    even contains the photo's address. This tells them nothing new: the public card already says whether a photo exists.
  - **No photo**: initials and “No photo yet”.
- Profiles with a photo were already offered first; now that is visible.
- Hindi: “फ़ोटो सदस्यों के लिए”, “अभी फ़ोटो नहीं”, and the photo's description for screen readers.

## Checks
- End to end **32/32** (new: Rohan, a member, is offered Kavya and her photo really loads; Arjun, not a member,
  sees “Photo for members” on her card and the page has no link to her photo). Unit **12/12**, database **36/36**,
  typecheck, lint, build clean. Screenshot: `shots/12-suggested-photos.png`.

## Noticed, not changed
- The small round avatar elsewhere still says “Photo of …” in English for screen readers in Hindi mode. Small; next
  time `Avatar` is touched.

---

# Round 12: PremSetu next to real matrimony sites (17 Dec 2026)

Compared with Shaadi.com, BharatMatrimony and Jeevansathi, from their app-store listings, help pages and press
(December 2026). Their prices change often and come from coupon and review sites, so treat them as rough.

| | Shaadi.com | BharatMatrimony | Jeevansathi | **PremSetu v2** |
|---|---|---|---|---|
| Price | Paid plans by months | Classic → Platinum, about ₹4,900–6,900 for 3–6 months (coupon sites) | Paid plans, plus paid "contact views" | **₹499 once, never expires** |
| Sign-up, search, send interest | Free | Free search and interest; messages and video calls paid | Free, with daily match alerts | Free sign-up and browse; **interest needs membership** |
| Phone numbers | "Verified phone numbers" for paying members | Paid | Paid ("view phone numbers and e-mail IDs") | **Only after both say yes**, members only |
| Checking profiles | Government-ID check on some profiles; photo check (human + AI, per press) | "Prime": 100% ID-checked | Shield badge; says 75% ID-checked; checks can take 24 h | **Every profile and every edit read by a person** before it shows; no ID check |
| Photo privacy | Setting: photo only to people you contacted or accepted | Settings | Settings | Members only; **no per-person setting yet** |
| Photos per profile | Up to 20 | Several | Several | **1** |
| Chat / video call | Yes | Yes (paid) | Paid messages | No (on purpose) |
| Horoscope | Yes | Yes (paid) | Yes | No (on purpose) |
| Match alerts by email | Yes | Yes | Daily | **No** |
| Hindi | Separate regional sites | Many community/language sites | Hindi | **Whole interface in Hindi**, one switch |
| Fake-profile complaints in app reviews | Some | Some | Many | (not live yet) |

## Where PremSetu is already ahead
- **Price**: one payment of ₹499 against thousands of rupees every few months. This is the headline for marketing.
- **Phone number privacy**: the big sites sell phone numbers; PremSetu shows them only after both people say yes.
  Fewer unwanted calls, which matters most to women and their families.
- **Every profile read by a person**, and changes go back to review. The big sites check IDs but still get fake-profile
  complaints in their reviews.
- One honest interface in plain English and Hindi, for every community, instead of dozens of community sites.

## Gaps, and what to do about them
| Gap | Decision |
|---|---|
| Photo only to people I accept (Shaadi has it) | **Built in round 13**: a setting “who sees my photo: all members / only my matches”. Enforced in the database. |
| Several photos | Build later (up to 5). Needs a small photos table and the same folder rule. **Built in round 16 (main + 4).** |
| Match alerts by email | Needs an email service (e.g. Resend) and a sending domain: **needs you**. Code can be ready before. **Code built in round 15; still needs you.** |
| Government-ID check | Not now: storing Aadhaar/PAN copies is heavy under the DPDP Act and needs a lawyer. Our person-reads-every-profile check is the trust story for launch. |
| Chat, video calls, horoscope | Left out on purpose (spam, moderation, cost). Revisit after launch if members ask. |
| “Recently active” | Cheap and useful: shows who is still looking. Candidate for a later round. **Built in round 14.** |

Sources: [Shaadi photo FAQ](https://response.shaadi.com/customer-relations/faq/photo) ·
[Shaadi photo limits](https://support.shaadi.com/support/solutions/articles/48000755499-i-want-to-add-photos) ·
[Shaadi app listing](https://apps.apple.com/in/app/shaadi-com/id480093204) ·
[Shaadi anti-scam (Tribune)](https://www.tribuneindia.com/news/impact-feature/how-shaadi-com-is-making-online-matrimony-safer-with-proactive-anti-scam-efforts-576166) ·
[BharatMatrimony Prime](https://www.globaldatinginsights.com/news/bharatmatrimony-launches-prime-membership-for-premium-users/) ·
[BharatMatrimony review](https://www.datingscout.com/bharatmatrimony/review) ·
[BharatMatrimony prices (coupon site)](https://www.grabon.in/matrimony-coupons/) ·
[Jeevansathi app listing](https://apps.apple.com/in/app/jeevansathi/id969994186) ·
[Jeevansathi review](https://www.datingscout.com/jeevansathi/review)

---

# Round 13: “Who sees my photo” (17 Dec 2026)

The first gap from round 12. Under *Account and privacy* each person chooses:
- **All members** (as before, the default), or
- **Only people I match with**: everyone else sees their initials and 🔒 “Photo after you match”; the photo appears
  for the other person the moment both have said yes.

## How it is enforced
- In the database (migration `20261222000001_photo_visibility.sql`): a `photo_visibility` column and one function,
  `photo_visible(profile)`, that every photo decision goes through: the photo route (`/api/photo`), the lists
  (browse, suggestions, shortlist) and the profile page. Asking for the photo directly by its address gives 404.
- Changing this setting **does not send a live profile back to review** (the guard trigger ignores this one column;
  every other change still goes back, tested).
- The public card says “Photo after you match” instead of promising a photo to members who would not get it.
- Hindi: “मेरी फ़ोटो कौन देखे”, “सिर्फ़ जिनसे मेरा मैच हो”, “मैच के बाद फ़ोटो”.

## Checks
- Database **40/40** (new: default rule; a match sees it, an unmatched member does not, the owner always does;
  the setting keeps the profile live but a city change still goes to review; only two values allowed; visitors
  cannot call the function).
- End to end **33/33** (new: Kavya chooses “only my matches” and stays Live; Rohan's card says “Photo after you
  match” and asking `/api/photo/<id>` directly gives 404; after they match, Rohan sees her photo).
- Unit **12/12**, typecheck, lint, build clean.

---

# Round 14: “Active today” (17 Dec 2026)

- Members now see **“Active today”, “Active this week” or “Active in the last 2 weeks”** on suggestion cards,
  browse cards, the shortlist and profile pages. People not seen for over two weeks show nothing. It answers the
  first question on every matrimony site: is this person still looking?
- **Suggestions** put recently active people first (after those whose photo you can see).
- **Privacy by design** (migration `20261223000001_activity.sql`): only the **date** is stored, never the time;
  members only ever see one of three buckets; non-members and visitors see nothing; nobody can read or change the
  table directly. It is written at most once a day when a signed-in person opens a page. *Account and privacy*
  now says so: “Members also see roughly when you were last here… Never the time.”
- Kept in its own table on purpose: writing to the profile would send live profiles back to review.
- Fixed from round 11's notes: photo descriptions for screen readers are now in Hindi too. And suggestion cards no
  longer stretch their photo when a neighbouring card is taller.

## Checks
- Database **43/43** (new: today shows 0 to members and nothing to non-members; a month-old visit shows nothing;
  the table cannot be read or written directly; visitors cannot call either function; touching activity keeps the
  profile live). End to end **33/33** (Rohan sees “Active today” on Kavya's card; Arjun, not a member, does not).
  Unit **12/12**, typecheck, lint, build clean.

---

# Round 15: emails for interest and matches (17 Dec 2026)

All three big sites email people when something happens; until now PremSetu only showed it on the site.

- **“Kavya sent you interest on PremSetu”** when someone sends interest, and **“You have a match on PremSetu”**
  to the sender when it is accepted. English with Hindi underneath (families often share one inbox, and we do not
  store a language per person). One button: *Open PremSetu*.
- **What is in the email:** only what the public card already shows: first name, age, city. **Never** the surname,
  phone number, interest note or photo. Tested.
- **Turn it off** under *Account and privacy → Emails from PremSetu* (on by default; every email has the link).
  Stored in its own table with owner-only rules and column grants (migration `20261224000001_email_prefs.sql`).
- Sent **after** the page has answered, so a slow or broken mail service can never slow down or break sending
  interest. Pressing “Send interest” twice no longer counts as a new interest (no double email).
- **Local mode writes emails to `.local-outbox/mail.jsonl`** instead of sending (like the test payment gateway).

## Needs you
- To send for real: a **Resend** account (free plan: 3,000 emails a month) and a **domain you own** verified there
  (needs DNS records). Then set `MAIL_PROVIDER=resend`, `RESEND_API_KEY`, `MAIL_FROM="PremSetu <hello@your-domain>"`.
  The app refuses to start with `resend` and no key, so it cannot silently fail.

## Checks
- Unit **15/15** (new: first name only, link to turn off, Hindi present, names cannot inject HTML).
  Database **45/45** (new: own setting only; others' settings invisible; only `on_interest` writable).
  End to end **34/34** (new: Rohan's email names “Kavya, 26, Jaipur” with no surname, number or note; after the
  match Kavya's email names Rohan and has no number). Typecheck, lint, build clean.

---

# Round 16: more photos (17 Dec 2026)

The last gap from the round 12 comparison that could be built without an outside account. All three big sites
allow several photos; PremSetu allowed one.

- **Up to 4 more photos** under *Edit profile → More photos* (shows `1/4` and so on; remove any of them).
  The main photo stays the one on cards; the others show on the full profile under *More photos*.
- **Same “who sees my photo” rule:** members, or only matches if the person chose that. Non-members and
  signed-out visitors never get them. The photo address (`/api/photo/<id>?p=<photo>`) asks the database
  as the viewer first, exactly like the main photo.
- **The team checks every new photo:** adding one to a live profile sends it back to review (done in the
  database, so it cannot be skipped). The review queue shows the extra photos as thumbnails.
- Stored in a new table `profile_photos` (migration `20261225000001_more_photos.sql`): own folder only
  (DB check), at most 4 (DB trigger), no editing, only the owner can remove. Deleting an account removes the
  files too.

## Checks
- Database **51/51** (new: own folder only; not for someone else; at most 4; live profile → review; members
  yes, non-members and visitors no; “only my matches” covers them; no edits, only the owner removes).
- End to end **35/35** (new: Kavya adds a second photo; Rohan, a member but not matched, gets 404 for it
  while she has “only my matches” on; after they match he sees it on her profile).
  Unit **15/15**, typecheck, lint, build clean.

---

# Round 17: “Download my data”, and a fix to the photo limit (17 Dec 2026)

## Download my data
The privacy policy promises a **right to access** (DPDP Act 2023), but there was no way to use it except
writing to us. Now *Account and privacy → Your data → Download my data* gives one JSON file with everything
we keep about you: account email, profile, phone number, photo list, partner preferences, email setting,
how recently you were active, interests sent (with your own notes) and received, shortlist, blocks and payments.

- Runs **as the person**, so the database rules decide what is in it: it can only contain what they may already see.
- Other people appear by id and first name only (and only if their card is still visible to you). Notes that
  *other* people wrote to you are **not** included: they are the other person's words. Your own notes are.
- Reports you filed are not in the file (the team keeps them for safety); the file says so.
- Not cached anywhere (`no-store`); signed-out visitors get 401.

## Fix: two uploads at once could get past the 4-photo limit
Found while checking round 16: two uploads in the same moment each counted 4 and both got in (5 photos).
The check now locks the profile first, so the second upload waits and is refused
(migration `20261226000001_photo_limit_lock.sql`). The new test fails on the round 16 code and passes now.

## Also
- The round 12 gaps table now says which gaps were built (rounds 13, 14, 16) and which still need you (email).

## Checks
- Database **52/52** (new: two connections upload at the same moment, the 5th is refused).
- End to end **36/36** (new: Kavya's file has her email, phone, extra photo and her note to Rohan; Rohan's file
  has her interest but not her note, email or number; a visitor gets 401). Unit **15/15**, typecheck, lint, build clean.

---

# Where things stand (end of the 17 Dec 2026 session)

**Done this session, all on `rebuild/next-supabase` and pushed (nothing merged into `main`, nothing deployed):**
rounds 7–9 pushed; Render crash explained (above); rounds 10–17: empty states, photo-first suggestion cards,
comparison with the big sites, “who sees my photo”, “Active today/this week”, interest and match emails,
up to 4 more photos, “Download my data”, plus the photo-limit race fix. Checks at the end: unit 15/15,
database 52/52, end to end 36/36, typecheck, lint, build clean.

**Needs you (in order):**
1. **The live v1 site on Render is down for good** (its MongoDB Atlas cluster was deleted). Suspend the Render
   service (recommended), or make a new Atlas cluster and set `MONGO_URI`. The exit-on-failure fix is only on this
   branch; it reaches Render only if you merge to `main`.
2. **A Supabase project** for v2 (the free plan is full: guild-press + beyondway). Then apply the migrations.
3. **Cashfree account + KYC** for real payments (the mock gateway is refused in production).
4. **Vercel project** with root `premsetu/web`.
5. **Resend + a domain you own** to send the emails (`MAIL_PROVIDER=resend`, `RESEND_API_KEY`, `MAIL_FROM`).
6. **Lawyer review** of the legal pages (and add “Download my data” to the privacy policy's right-to-access text).
7. Decide whether to open a pull request from this branch (I did not open one).

**Next rounds if you want more:** reports you filed in “Download my data” (needs a narrow read rule);
a weekly “new people for you” email (needs a scheduler once on Vercel); letting people reorder photos.

---

# Round 18: pay by UPI directly (17 Dec 2026)

So PremSetu can take money with or without a gateway, the way v1 did, but without v1's weakness
(v1 let anyone press "I have paid" and become a member).

## For members (*Membership* page)
- A **QR code**, the UPI ID and payee name, and on phones an **Open UPI app** button with ₹499 filled in.
- After paying, they type the **12-digit UTR** (spaces and a "UTR:" label are fine). The page then says:
  “We have your UTR … our team checks it against our bank statement and switches on your membership,
  usually within a few hours (9 am to 9 pm). We will email you. Please don't pay again.”
- If the team refuses it, the member sees the reason and can send a corrected UTR.
- Cashfree stays as the instant option when it is set up; UPI shows next to it (or alone, `PAYMENT_PROVIDER=none`).
- English and Hindi.

## For the team (*Admin*)
- **UPI payments to check**: name, amount, UTR, time, phone. **Confirm paid** (membership on + email to the member)
  or **Refuse** with a note. Both logged with the admin's id (`payment.upi_confirmed` / `payment.upi_refused`).
- An email to `ADMIN_EMAIL` for every new UTR (first name, amount, UTR, link to Admin).

## Rules in the database (migration `20261227000001_upi_manual.sql`)
- Claims are written by the server only, at the server's price. Nothing is granted by a claim.
- A UTR is 12 digits and can back only one payment (a refused one frees it). One claim waits per person.
- Only an admin can confirm, through `admin_review_upi()`, which locks the row (two admins cannot both act)
  and only touches open UPI claims (never a gateway order).

## Also
- Gateway payments now email the member “Your PremSetu membership is on” too.
- “Download my data” includes the UTR and the team's note on your payments.

## Checks
- Database **57/57** (5 new: members cannot write or confirm a claim; UTR format, once only, one open claim;
  refusal frees the UTR and is logged; confirm → member, logged, only once; a gateway order cannot be confirmed this way).
- Unit **19/19** (UPI link, UTR cleaning, both new emails). End to end **39/39** (QR and link shown; wrong UTR explained;
  claim waits and is not membership; admin alert email; same UTR refused for someone else; admin confirms →
  member, email, audit log). Typecheck, lint, build clean.

---

# Round 19: legal pages brought up to date (17 Dec 2026)

The Terms, Privacy and Refund pages were still the v1 text (chat, horoscope fields, Cloudinary, deletion by email,
"June 2025"). A privacy notice that does not match what the app does is itself a legal risk, so all three were
rewritten against v2 as built, and the pages payment gateways ask for were added.

- **Terms**: matrimonial purpose only (not dating), intermediary status, profiles made by family, team review is not an
  ID check, both payment ways, the IT Rules 2021 rule 3(1)(b) list of prohibited content and the penalties, reporting
  and grievance times (24 h acknowledge / 15 days resolve), self-serve deletion, indemnity, severability.
- **Privacy** (the DPDP Act 2023 / Rules 2025 notice): every kind of data v2 actually keeps, who sees what, processors
  (Supabase Mumbai, Vercel, Resend, Cashfree), retention, rights with the exact place on the site to use each one
  (download, edit, delete, withdraw consent, nominate), breach notice, cookies, children, grievance officer.
- **Refund**: same rules as before (no refund once delivered; duplicate, not switched on, unauthorised), plus direct UPI
  and a refund if a paid profile is not approved. 7-day request window kept.
- **New**: `/about` (About us) and `/delivery` (Service delivery policy), both linked in the footer and the sitemap.
  Cashfree lists About us as mandatory and shipping/delivery as conditional.
- **Sign-up** now also confirms the intent to marry and that the details are true (MeitY matrimonial advisory).
- All business details come from one file, `lib/business.ts`.

## Checks
- End to end **39/39**; the axe scan now covers Terms, Privacy, Refund, Delivery, About and Contact (no serious issues),
  and Privacy and About are checked at phone width. Unit 19/19, typecheck, lint, build clean.

---

# Round 20: a modern look, and the Vercel fix (17 Dec 2026)

The audience is millennials who judge an app in seconds by how it looks. v2 worked but read like a
form. This round changes the whole design system at once, so every page moves together.

- **Type:** Fraunces (warm display serif, headings) + Plus Jakarta Sans (body), self-hosted by `next/font`
  (no request to Google from the visitor's browser; the CSP is unchanged).
- **Surfaces:** blush page, white cards with soft shadows and 20 px corners, pill buttons with a rose glow,
  12 px inputs with a soft focus ring, glass header, dark plum footer with the Hindi tagline.
- **People cards are photo-first everywhere** (home, browse, shortlist, suggestions), 2 across on phones,
  up to 4 on desktop, like Hinge/Bumble/Shaadi's newer app. No photo (or not allowed to see it) → a gradient
  portrait with initials, the same colours for the same person, instead of a flat grey box.
  "Checked" tick on every card (every listed profile is approved by the team).
- **Phones, signed in:** an app-style bottom tab bar (For you · Browse · Saved · Profile) with the
  waiting-interest count on "For you".
- **Vercel:** the failed deploy ("Output Directory public is empty") means the project built the repo root
  (the old CRA app) instead of the Next.js app. `web/vercel.json` now pins framework, install and build
  commands; the project's **Root Directory must be `web`** (see the end of this file).
- `npm test` and `npm run test:db` now work on Linux and Windows (quoted globs).

Checks: unit 19/19, database 57/57, end to end 40/40 (with the axe scan), typecheck, lint, build clean.

---

# Round 21: a home page that sells (17 Dec 2026)

Modelled on how Hinge, Bumble and the newer Shaadi/Jeevansathi landing pages work: one clear promise,
real people above the fold, trust in numbers, then privacy, price and questions.

- **Hero:** soft rose/saffron glow, a "Matrimony for every Indian family" pill, a big serif headline,
  large pill buttons, and three approved profiles fanned like cards with floating "Interest accepted" /
  "Checked by our team" chips. On phones, a row of profile avatars with the approved count instead.
- **Facts strip:** ₹499 once · 1 day to check a profile · every religion, community and state ·
  0 numbers shown before you both say yes. (All true by design, no made-up user counts or reviews.)
- **People:** up to 8 photo-first cards.
- **How it works:** three numbered tiles with icons.
- **Privacy band** (dark plum): number stays yours, you choose who sees your photo, block and report.
- **Price:** gradient-bordered ₹499 card, plus what is free.
- **FAQ** as separate cards with a rotating plus; **closing call to action** on a deep brand gradient
  (white text passes AA at every colour stop).

Checks: unit 19/19, end to end 40/40 (with the axe scan), typecheck, lint, build clean.

---

# Round 22: profile pages people want to read (17 Dec 2026)

- **Full profile:** a large 4:5 photo (or gradient portrait) beside the name in big serif type with the
  "checked" tick, place and age, an "Active" line, and **quick-fact chips with icons** (work, education,
  height, mother tongue, diet, family). "About" is set in large serif type, like a quote. Extra photos sit
  as thumbnails under the main photo.
- **Details** are grouped into three cards: The basics · Education and work · Faith, family and lifestyle.
- **Action box** has a rose top edge; a match shows a bigger "call" button.
- **Phones:** a sticky "Send interest" (or "… is interested in you") button above the tab bar jumps to the
  action box, so the next step is always one tap away.
- **Locked profile (visitors, non-members):** big portrait, name, chips, and a clear "What members see"
  list (photos, their own words, education/work/income, family/diet/height, interest and phone) with the
  sign-up or ₹499 button.

Checks: end to end 40/40 (with the axe scan), typecheck, lint, build clean.

---

# Round 23: My PremSetu feels like an app home (17 Dec 2026)

- **Greeting + three stat tiles** (Matches · Waiting for your answer · Interest you sent), each a link to its
  section; "waiting" turns rose when someone is waiting.
- **Profile card:** the avatar sits inside a **completion ring** (like LinkedIn / Bumble), with "Live" and
  "89% complete" beside it.
- **Interest waiting for you moves to the top**, highlighted, when there is any, so the one thing to do
  today is first.
- **Suggested for you:** a swipeable row on phones (snap scrolling), 3–4 across on desktop.
- Section titles with icon tiles; account links as a tidy menu with icons and chevrons.
- Test fix: one end-to-end check sliced the page text up to the first "Matches"; the new stat tile also says
  "Matches", so it now slices after the "Suggested for you" heading (same check).

Checks: end to end 40/40 (fresh database, with the axe scan), typecheck, lint, build clean.

---

# Round 24: sign-up, log-in and membership that feel trustworthy (17 Dec 2026)

- **Log in / sign up** share a split screen on desktop: a dark brand panel (logo, the Hindi tagline, three
  trust points) beside the form. Phones get just the form.
- **Show/hide password** button on both forms, and on sign-up a **live checklist** (8+ characters, capital,
  small letter, number) that ticks green as you type: the same rule the server checks.
- Sign-up is split into "1 · About the profile" and "2 · Your account"; option tiles are rounded and turn
  rose when chosen; big full-width submit buttons.
- Log in: "Welcome back"; on the demo site the one-tap sample accounts sit under the form, two across.
- **Membership:** centred headline with three trust points; Free (₹0) vs Member (₹499, gradient border and
  glow) side by side; UPI section with numbered steps, the QR in a card, and a **Copy** button for the UPI ID.

Checks: unit 19/19, end to end 40/40 (with the axe scan), typecheck, lint, build clean.

---

# Round 25: save with a heart, filters as chips (17 Dec 2026)

- **Heart on every card** (home, browse, suggestions, shortlist) for signed-in people with a profile: one tap
  saves to or removes from the shortlist, and it flips straight away (optimistic) while the server saves.
  It is a plain form underneath, so it also works before JavaScript loads. Same database rules as before
  (you can only save people whose card you can see and whose gender you seek).
- **Browse:** the result count and the filters in use as rose **chips with ×**; each removes just that filter.
  Filter box is two columns on phones, so results start higher up.
- Demo notice is one or two short lines on phones instead of four.

Checks: end to end 40/40 (with the axe scan), typecheck, lint, build clean.

## Round 26: edit profile
- Photo inputs are now tap-to-choose drop zones with a live preview of the picked photo (`components/photo-picker.tsx`); the real file input stays in the form, so uploads work exactly as before.
- On phones the sticky "Save profile" bar sits above the bottom tab bar instead of under it; full-width save button on phones.
- Section legends use the small rose eyebrow style; larger profile photo.
- Checks: tsc, eslint, unit 19/19, db 57/57, build, e2e 40/40.

## Round 27: preferences, account, safety, 404
- Preferences: religion, marital status and state checkboxes are now tappable pill chips (✓ when picked), like modern dating apps' filter pickers. They are still real checkboxes, so keyboard and screen readers work as before.
- Account: the email setting is a toggle switch (`.switch`, `role="switch"`) in a soft panel.
- Safety: tips in a 2-column grid with gradient number tiles; "If something feels wrong" is a dark plum band with the emergency numbers.
- 404: brand-gradient compass badge on a soft glow.
- Checks: tsc, eslint, unit 19/19, build, e2e 40/40.

## Round 28: Hindi typography
- Hindi now uses Mukta (Devanagari subset, self-hosted by next/font) instead of whatever system font the phone has. Latin words in Hindi pages still use Jakarta/Fraunces; the browser picks per letter.
- Under `lang="hi-IN"`: no negative letter-spacing on headings (it broke the headline's top line) and a little more line height.
- Checked home and My PremSetu in Hindi on phone and desktop.
- Checks: tsc, eslint, unit, build, e2e 40/40.

## Round 29: "What you have in common"
- New panel on full profiles (members, and your own facts vs theirs): same city (or state), mother tongue, religion, diet, family type, shown as chips under the main card. Pure helper `lib/common.ts` with 3 unit tests (blank never counts; same city name in another state doesn't count).
- Only compares facts the viewer can already see on that page plus their own profile; no new query of anyone else's data.
- Checks: tsc, eslint, unit 22/22, build, e2e 40/40.

## Round 30: profile prompts (big feature)
- People can answer up to 3 short questions (Hinge-style): "A perfect Sunday for me…", "My family in one line…", "What matters most to me…", "The food I can never say no to…", "What always makes me laugh…", "I'm looking for someone who…". English + Hindi.
- Shown on full profiles as large serif quote cards (members only, like the rest of the full profile); edited in a new "Prompts" card on /me/edit; shown to admins in the review queue.
- Safety: new migration `20261228000001_prompts.sql`. `profiles.prompts` jsonb with a DB check `prompts_ok()` (array of ≤3, known question ids, no repeats, 1–200 chars, exactly `q`/`a`). Lives on `profiles`, so RLS, "Download my data" and the review guard apply: changing prompts on a live profile sends it back to review. Not in `profile_cards`. Answers with phone numbers, emails or handles are refused.
- Demo seed: sample answers for Aditi, Sneha, Rohan and Arjun.
- Tests: 3 new DB tests (bad shapes refused, back-to-review, cards have no prompts): 60/60. 3 new unit tests for the form schema: 25/25. New e2e check (contact details refused, answer appears on the profile): 41/41.

## Round 31: loading skeletons and "stand out" nudges
- Browse and My PremSetu (and pages under /me) show skeletons shaped like the real photo cards while loading on a slow connection (`components/skeletons.tsx`; pulse only when motion is allowed). Still no root loading.tsx.
- My PremSetu: a "Make your profile stand out" box with one-tap links (no photo → add one; no or few prompts → answer one; no extra photos → add some). Each link jumps to the right section of the editor.
- Checks: tsc, eslint, unit, build, e2e 41/41.

## Round 32: the match moment
- Accepting an interest now opens the other person's profile with an "It's a match!" card (brand gradient, soft floating hearts that respect reduced motion) and a big "Call {name}" button. Accepting from My PremSetu or from their profile both land there. The e2e journey now checks this.
- My PremSetu: when there are fewer than 4 suggestions, a "See everyone" tile fills the row and links to Browse.
- Admin reviewed visually: no changes needed (prompts now show in the review queue since Round 30).
- Checks: tsc, eslint, unit, build, e2e 41/41.

## Round 33: note openers when sending interest
- The "Add a short note" box now offers tap-to-use openers: a greeting, one about their first prompt ("I liked your answer to “A perfect Sunday for me”."), one about something you share (from Round 29), and "Would your family like to talk?". Tapping adds the line; people can edit it. Live 0/300 counter.
- Same form post and server checks as before (`#note`, contact details still refused).
- Checks: tsc, eslint, unit, build, e2e 41/41.

## Round 34: a line of personality on member cards
- Members browsing (Browse and "Suggested for you") see each person's first prompt answer on their card, as a short serif quote (2 lines). Screen readers hear the question first.
- Comes from the member query on `profiles` (RLS), not from `profile_cards`; non-members and signed-out visitors never get it.
- Checks: tsc, eslint, unit, build, e2e 41/41.

## Round 35: edit page jump bar, Hindi check of new features
- /me/edit: a sticky row of section chips under the header (Photo · More photos · Profile details · Prompts) so nobody has to scroll a long form to reach prompts.
- Hindi checked on the match moment, prompts and note openers (phone width): text fits, Mukta renders.
- Phone menu checked open: solid card, nothing overlapping.
- Checks: tsc, eslint, unit, build, e2e 41/41.

## Round 36: install as an app, better share preview
- Web app manifest (`app/manifest.ts`): "Add to home screen" opens PremSetu full-screen at My PremSetu, with the bottom tabs, rose theme colour. PNG icons generated at build (`/app-icon/192`, `/app-icon/512`, maskable) plus an iPhone `apple-icon`.
- The WhatsApp/social share picture (`opengraph-image`) redrawn in the new style: logo, headline, three fact pills and three fanned initial cards (no real people). Profile pages still have no share preview and stay `noindex`.
- Checks: tsc, eslint, unit, build, e2e 41/41.

## Round 37: speed and Lighthouse
- Lighthouse (phone, slow 4G simulated) on home, browse, membership, register: accessibility 98–100, best practices 100, SEO 100 (membership redirects signed-out visitors to the noindex login, as intended), layout shift 0.
- Fonts were the slow part (≈480 KB preloaded). Dropped the unused Fraunces "SOFT" axis (120 KB → 67 KB) and Mukta (Hindi) is no longer preloaded: browsers fetch it only when Devanagari text is on the page. LCP: home 5.7 s → 4.3 s, browse 4.9 s → 3.8 s (simulated slow 4G; demo database adds server time).
- Browse: the result count is now an h2 (inside the live region), so card headings follow in order. Browse accessibility 98 → 100.
- Checks: tsc, eslint, unit, build, e2e 41/41.

## Round 38: forgotten password (a missing basic), Supabase email links
- New "Forgot password?" link on login → `/forgot` (email) → email with a link → `/reset` (new password, live rules checklist) → logged in on My PremSetu with a confirmation. English + Hindi; email is bilingual.
- Safe by design: the answer is the same whether or not the email has an account (and no email is sent for unknown ones); 5 requests per email per 15 minutes; local-mode links are signed, expire in 1 hour and stop working once used (the signature covers the current password hash, so no new table). Demo site explains it sends no emails.
- Supabase mode: password reset uses Supabase's own email. Found and fixed a go-live gap: nothing turned Supabase email links (sign-up confirmation too) into a session. New `/auth/confirm` route handles both `code` and `token_hash` links. **Needs you at go-live:** add `<site>/auth/confirm` to Supabase's Redirect URLs (CLAUDE.md, Going live).
- New e2e check (reset journey, unknown email gets nothing, link works once, old password refused, new one works): 42/42.

## Round 39: change password, sign out other devices
- Account and privacy page: a "Password" card (current + new password with the live rules checklist). Wrong current password counts towards the same 5-tries lockout as logging in.
- Security fix: in local mode a password reset or change did not end other sessions. The session cookie's signature now covers a fingerprint of the password hash, so changing it signs out every other browser; the one that made the change stays signed in. Supabase mode signs out other sessions too. (Side effect: everyone on a local/demo database logs in once more after this deploy.)
- New e2e check (old session gone after reset, wrong current password refused, other browser signed out, this one kept): 43/43.

## Round 40: full-screen photo viewer, faster e2e
- Tap any profile photo (main or extra) to open it full-screen, Instagram/Hinge style: native `<dialog>` (focus trapped, Esc closes, focus returns to the photo), arrows and ←/→ keys, swipe on phones, "2 of 3" counter. English + Hindi labels. Photos still come only through `/api/photo` (the viewer reuses the same links).
- e2e: each check now prints its time. The two slowest (login lockout 185 s, forgot password 126 s) were the test helper waiting out a 30-second navigation timeout after forms that answer in place; it now waits for the action's response and a quiet network instead.
- New e2e step (open the extra photo, "2 of 2", ← gives "1 of 2", Esc closes); screenshot `shots/06b-viewer.png`.

## Round 41: "How you look in lists" on your own profile
- Viewing your own profile now shows your list card twice, side by side: as members see it (photo unless it is for matches only, height, first prompt, "Active today") and as everyone else sees it (initials, public facts only). Built from your own row with the same rules the card queries use, so nothing new is exposed. A link goes to "Who sees my photo". Drafts are told the card shows in lists once approved. Like Hinge/Bumble's "preview", it answers "what do people actually see?" before a member pays or uploads.
- e2e: the prompts check also asserts the preview (prompt shown on the members card only, draft notice).

## Round 42: no sideways scrolling on small phones
- Found by measuring every page at 360px and 320px (common budget Android widths), English and Hindi: Contact (+81px), My PremSetu for non-members (+30px) and Membership (+9px at 320px) scrolled sideways, cutting off the right edge of cards (visible in the phone screenshots).
- Cause: CSS grids without a column template size to their widest content. Fix at the root: every `.grid` now defaults to one shrinkable column (base layer; any `grid-cols-*` still wins). Plus: long button labels may wrap (`btn-wrap`), the contact facts list wraps long emails, the UPI step wraps long UPI IDs.
- Re-checked: no page wider than the screen at 320 or 360px, signed out, member and non-member, both languages; desktop and phone screenshots unchanged otherwise.
- New e2e check (8 public + 6 signed-in pages at 360px): 44/44.

## Round 43: phone browse puts people first
- Browse on phones: the four filter boxes and buttons used to fill the whole first screen. They now fold into one "Filters" bar showing what is set ("18–60 · Hindu · Anywhere") and how many filters are on; tap to open the same form. Tablets and desktop are unchanged. Results start on the first screen, like Airbnb or any dating app.
- Cards: long names used to cut off the age ("Harleen Kaur, …"). Now the name shortens and the age and tick always show. Kept inline so screen readers still hear "Harleen Kaur, 32" as one phrase (flex would have split it).
- e2e: the 360px check also opens the phone filter bar: 44/44.

## Round 44: Hindi check, shorter phone home page, database tests
- Hindi read-through on a phone of this session's new parts (filter bar, list-card preview, photo viewer labels): all translated, nothing clipped.
- Home on phones: "People on PremSetu" is now one swipeable row instead of 8 stacked cards (page about 960px shorter, so "How it works" and the price come sooner). Tablet/desktop keep the grid.
- Stat tile "Every / religion, community and state" read oddly; now "All / religions and communities welcome" (Hindi too).
- `npm run test:db`: 60/60. e2e 44/44.

## Round 45: profile checklist for new members, nothing hides behind the tab bar
- Profile editor, drafts: the one-line "To send your profile for review, add: religion, mother tongue, city…" is now a checklist card: "Finish your profile · 3 of 9 done", a progress bar, and one chip per missing item (+ City, + Height, + A photo…). Each chip jumps to its field and focuses it. English + Hindi.
- Found while testing on a phone: scrolling something into view (jump links, keyboard focus, find-in-page) could leave it under the fixed bottom tab bar or the sticky header; the e2e browser even tapped "Browse" while aiming at "Change password". Now the page has scroll padding for the header and, on phones, the tab bar, so focused fields and buttons always stop in the visible area. Tests also centre a button before clicking it.
- e2e: the sign-up check asserts the checklist and its links: 44/44.

## Round 46: a real "you're a member" page, slim footer in the app
- Membership page for members: no more sales page with "You are a member." tucked into the price card. Members see a confirmation: badge, "You are a member.", since when, what membership gives, and two next steps (Browse profiles, See your matches).
- Signed in on a phone, the footer was a full marketing footer (brand pitch, two link columns) under every screen, below the tab bar's job. It is now two compact rows of the same links plus the business line (kept for the payment gateway and legal pages). Visitors and wider screens keep the full footer.
- Checks: tsc, eslint, unit, build, e2e 44/44.

## Round 47: account page jump bar, links to a section actually land there
- Account and privacy (≈3,900px tall on a phone, 7 sections): the same sticky jump bar as the profile editor (Who sees what · Photo · Emails · Blocked · Password · Your data · Delete account). English + Hindi.
- Bug: links to a section of another page (Membership → "See your matches" → `/me#matches-h`, the tips on My PremSetu → editor sections, profile preview → photo setting) opened the page at the top, because the section streams in after Next.js tries to scroll. A small `HashScroll` helper in the layout waits for the section and scrolls to it. Section offsets (`scroll-mt-*`) retuned to the new page scroll padding, so jumps stop just under the header (and jump bar) everywhere.
- e2e: the UPI member check taps "See your matches" and asserts the Matches heading is in view: 44/44.

## Round 48: interest rows on small phones, show/hide on every password box
- My PremSetu, "Interest you received/sent": on a 360px phone the name column was squeezed by the buttons ("Sneha," / "31" on two lines). The name now keeps at least ~10rem; Accept/Decline drop below as two full-width buttons, and "Waiting · Withdraw" sits on its own line at the right.
- Change password: "Current password" now has the same show/hide eye as "New password" (one `PasswordField` component, with id/name props).
- Checks: tsc, eslint, build, e2e 44/44.

## Round 49: WhatsApp after a match
- Most Indian families make first contact on WhatsApp, not a cold call. Once two people match, the profile (side card and the "It's a match!" moment) now has a "WhatsApp" button next to Call. It opens a chat with a polite first line typed in ("Namaste Aditi, we matched on PremSetu. Shall we talk?", Hindi when the site is in Hindi); the person still presses send.
- Privacy unchanged: the link is built only from a number the database already lets this viewer see (matched members), so nobody else gets it. e2e asserts the link appears after the match and that visitors get no call or WhatsApp link.
- `whatsappLink()` in `lib/fields.ts` + 3 unit tests (country code, spacing, Hindi encoding): unit 28, e2e 44/44.

## Round 50: Lighthouse re-check after this session's UI work
- Phone, simulated slow 4G, demo build: home 84 / 100 / 100 / 100 (performance / accessibility / best practices / SEO), LCP 4.1 s (Round 37: 4.3 s); browse 87 / 100 / 100 / 100, LCP 3.8 s; register 90 / 100 / 100 / 100, LCP 3.4 s. Layout shift 0 everywhere.
- On the demo site the largest paint on phones is the three-line demo banner; a live site (no banner) paints the hero heading instead. Nothing cheap left: one 14 KB stylesheet, 20 ms server time.

## Round 51: "Recently active first" for members
- Browse → More filters → Order: members can now pick "Recently active first" (Hindi too), like dating apps that surface people who will actually reply. Ordered by the existing `active_days()` (members only, day precision, nothing older than 14 days), so it shows no more than the "Active today / this week" badges already do. Visitors and non-members are not offered it, and a hand-typed `?sort=active` falls back to the normal order for them.
- New e2e check (members' list is in activity order; visitors have no such option): 45/45.

## Round 52: the browser tests pass on the demo database too
- The public demo (Vercel, `start:demo`) had not been run through the e2e suite this session. Doing so found two checks that assumed emails are sent; the demo deliberately sends none. On the demo they now check the demo answer instead ("This demo site does not send emails…") and change the sign-up password. The demo-login screenshot also waits for the page to finish loading (an old copy showed it unstyled, mid-load).
- e2e: 45/45 against `start:local` and 45/45 against `start:demo`.

## Round 53: real photos in your Matches and Interest lists
- My PremSetu's Matches / Interest received / Interest sent lists always showed initials, even for people whose photo you may see. They now show the photo whenever the database's photo rule allows it (`photo_visible`, the same rule as cards and the shortlist): members see members' photos, "matches only" photos appear once you match, non-members still see initials. Photos still load only through `/api/photo`.
- e2e: after the match, Rohan's Matches list shows Kavya's ("matches only") photo: 45/45.

## Round 54: call or WhatsApp a match straight from My PremSetu
- Each row in Matches now has a call button and a "WhatsApp" button (same typed greeting as on the profile) instead of "See number" → profile → number. Numbers come from `visiblePhones()`, which reads `profile_contacts` as the viewer, so RLS hands back only numbers this person may see (matched members); anyone else keeps the "See number" link.
- e2e: Rohan's Matches list has call and WhatsApp links for Kavya after the match: 45/45.

## Round 55: polish on the new contact buttons
- Matches list: the call button now has the same outline as the WhatsApp button next to it (it looked like a stray icon).
- "It's a match!" copy now says "call or WhatsApp to introduce your families" (Hindi too), matching its two buttons. Phone screenshot checked.
- Checks: tsc, eslint, unit 28, build, e2e 45/45.

## Round 56: a safety line wherever a number appears
- Matrimony fraud in India usually starts right after numbers are exchanged (requests for money, "customs fees", meeting alone). Wherever a match's number now shows (the "It's a match!" moment, the match card on the profile, the Matches list) there is one calm line: "Stay safe: talk first, meet in a public place with family, and never send money." with a link to Safety tips. English + Hindi.
- e2e asserts the line next to the number: 45/45.

## Round 57: Hindi sweep on small phones, date of birth picker fixed
- Hindi screenshots at 360px of the member page, Matches, account and footer: all fine. The 320/360px overflow scan (English and Hindi) found nothing.
- Register: the Day dropdown was clipped ("Da y") on phones. The date of birth row now uses a container query: Day + Month + Year on one row when there is room (390px phones and up), and Year moves to its own full-width row on narrower phones, so "September" and the Hindi labels always fit. Tighter select padding on these three.
- Checks: tsc, eslint, unit 28, build, e2e 45/45.

## Round 58: the empty shortlist suggests people to start with
- "Saved" was a dead end for new people (empty card + one button). Like Hinge/Bumble's empty tabs, it now shows "Start with these": up to 4 people from the same suggestions as My PremSetu (your preferences, nobody you already sent or got interest from), each with the save heart. Shown only when the shortlist is empty and preferences are set; same RLS-bound queries, so non-members see cards only.
- Checks: tsc, eslint, unit 28, build, e2e 45/45.

## Final checks (night of 17 Dec, ~00:45 IST)
- tsc, eslint, unit 28/28, `next build`, RLS tests 60/60 (`npm run test:db`), e2e 45/45 against the local Postgres build and against demo mode.

## Needs you (only you can do these)
1. **Vercel `premsetu-web`**: the project is not in the Vercel account connected here (the team has only `client` and `premsetu`), so I could not change it. In its Settings → Build and Deployment set **Root Directory = `web`**, **Framework Preset = Next.js**, and turn **off** any Output Directory override (the "Output Directory public is empty" error comes from a static/Other preset). `web/vercel.json` already pins framework, install and build. For the demo add env vars `DATABASE_URL=pglite`, `PREMSETU_DEMO=1`, `SESSION_SECRET=<long random>`, then redeploy from branch `rebuild/next-supabase`.
2. **Supabase**: create a project (the free plan is full), apply `supabase/migrations`, seed only the admin, set `PREMSETU_MODE=supabase` + keys; in Authentication → URL configuration set the Site URL and add `<site>/auth/confirm` to Redirect URLs.
3. **Cashfree**: finish KYC, add `CASHFREE_*` keys, `PAYMENT_PROVIDER=cashfree`, webhook `<site>/api/payments/webhook/cashfree`. Until then: UPI only (`PAYMENT_PROVIDER=none`).
4. **Real UPI details**: `UPI_ID`, `UPI_PAYEE`, `ADMIN_EMAIL` (claims alert goes there).
5. **Email**: a Resend account + verified sending domain, `MAIL_PROVIDER=resend` and its key.
6. **Lawyer review** of Terms, Privacy, Refund, Service delivery.
7. **v1**: the Render service is down and its MongoDB Atlas cluster is gone, so the old site no longer works; decide whether to retire it.
8. **Merge decision**: everything is on `rebuild/next-supabase` (no PR opened). Open a PR into `main` when you are ready to switch.

## Round 59: first names on cards, a friendlier demo login (continuing to noon IST)
- Cards in every list (Browse, Suggested, Saved, Home, "How you look in lists") show **first name + age**, like Hinge and Bumble. Full names cut to "Priya N… , 29" on 4-column rows; the full name is still on the profile.
- Heights use no-break spaces, so "5 ft 4 in" never splits across two lines on a card (English and Hindi).
- Login (demo site): the sample accounts now come first, as rows with an avatar, the name in bold and the role underneath (they were wrapping pills), then an "or log in with your email" divider, then the form. Before, the divider sat under the email form and read backwards.
- Checks: tsc, eslint, unit 28, build, e2e 45/45.

## Round 60: the heart pops and a toast confirms
- Saving someone from any card used to just turn the heart pink. Now, like Instagram's "Saved" bar: the heart does a small pop, and a dark pill rises above the tab bar, "Saved to your shortlist · View" (View opens Saved); un-saving says "Removed from your shortlist". English + Hindi.
- `components/toaster.tsx`: one global `<Toaster>` in the layout (a polite live region, so screen readers hear it) and a `toast({ text, href, link })` helper any client component can call. Animations honour reduced motion.
- e2e: new check "heart on a card: pops, confirms with a toast, and undoes": 46/46.

## Round 61: dark mode (big one)
- Most millennial phones run in dark mode at night, when people browse matrimony apps most. PremSetu now has a full **dark theme** in warm plum (not grey): it follows the phone/computer setting by default, the desktop header has a moon/sun button, the phone menu has a "Dark mode / Light mode" row, and Account → **Appearance** offers Auto / Light / Dark (English + Hindi).
- How: every colour was already a token, so dark mode is a second set of token values (`globals.css`). Filled buttons get their own `--color-action` so white text stays readable while rose links turn light pink. The choice is a `theme` cookie; the server puts `data-theme` on `<html>`, so there is no white flash on load. The browser's own controls, scrollbars and the address-bar colour switch too.
- Fixes found by the dark scan: the logo's "Prem"/"Setu" were fixed hex colours (now tokens), the card heart and photo badge used white backgrounds, the toast used the text colour as its background.
- Checked: screenshots of home, login, register, My PremSetu, Browse, a profile, profile editor and account in dark on phone and desktop; axe finds no serious problems in dark on 18 pages; nothing scrolls sideways at 320/360px (the phone header keeps the toggle in the menu so it fits).
- e2e: new check "dark mode: follows the system, passes axe, and the toggle and Auto choice are remembered": 47/47.

## Round 62: "Share with family"
- In India the family decides together, and today that happens in the family WhatsApp group. Every profile (full or card view) now has **Share with family**: on phones it opens the share sheet (WhatsApp, Messages…) with "Have a look at Priya's profile on PremSetu: <link>"; on desktop it copies that text and the toast offers a **WhatsApp** button (WhatsApp Web). English + Hindi.
- Privacy: only the link is shared. Whoever opens it sees what the site already shows them (visitors and non-members get the public card only), so nothing new is exposed.
- Profile side panel: Save and Share are stacked full-width buttons (side by side they wrapped to two lines on phones).
- e2e: the heart/toast check now also shares Rohan's profile and checks the WhatsApp link carries it: 47/47.

## Round 63: page transitions and a photo that grows into the profile
- Pages no longer just swap: the old page fades out in ~0.1s and the new one fades in while rising 8px (React's `<ViewTransition>` in `app/template.tsx`, the View Transitions API). The header and the phone tab bar stay perfectly still above it, like a native app.
- Tap a card and its photo **morphs** into the big photo on the profile (shared name `ph-<id>` on the card photo and the profile photo), the way Hinge and Instagram open a post. The own-profile preview cards opt out so the same person is never named twice on a page.
- Browsers without View Transitions (older Safari/Firefox) simply swap pages as before; reduced-motion users get no animation.
- e2e found that a click during the 0.3s transition is swallowed (the browser draws the transition on top). People don't click that fast, but the robot does: `clickButton` now waits for transitions to finish, and the forgot-password check waits for the new page's form instead of only the URL.
- Checks: tsc, eslint, unit 28, build, e2e 47/47.
- Also ran the whole e2e suite against demo mode (what the public demo runs): it caught that Round 59's new sample-account rows (name and role on two lines) no longer matched the demo check's button text. The check now finds Rohan's row by its account and checks the role text: 47/47 on demo and on local Postgres.

## Round 64: the "someone likes you" moment, in the demo and redesigned
- The demo's sample accounts never had an interest waiting for them, so visitors never saw the app's key moment. New `supabase/demo-seed.sql` (demo mode only, after the normal seed; tests and Supabase never load it): Harleen → Rohan, Joseph → Aditi, Sana → Arjun, each with a short note. The senders are made members, since only members can send interest. Priya and Karan stay non-members because the e2e suite pays as them.
- "Interest you received" is redesigned like Hinge's Likes: a big rounded photo/portrait, "Name, age", "city · 5 hours ago", their note as a speech bubble, then two equal big buttons (♥ Accept / Decline) and "See Harleen's profile". It was a small avatar squeezed beside the note. English + Hindi time words ("5 hours ago", "कल").
- Found while testing: at 360px the "Answer the interest waiting for you" button in an empty state was 58px too wide. Empty-state buttons now wrap their label.
- e2e: the demo check asserts Rohan has an interest to accept. 47/47 on local Postgres and on demo mode.

## Round 65: "It's a match!" feels like one
- The match moment now opens with both people side by side (your photo/portrait, a white heart that pops, theirs), like the classic dating-app match screen, plus one short confetti burst in the brand colours (skipped with reduced motion). Then Call / WhatsApp / safety line as before.
- Demo data: the sample senders have phone numbers, so accepting in the demo shows the Call and WhatsApp buttons (before, Rohan saw "shows here when you are a member" although he is one).
- If a matched member has no phone on file (shouldn't happen for real accounts, which need one to sign up), members now read "There is no phone number on their profile yet…" instead of being told to become a member.
- Checks: tsc, eslint, unit 28, build, e2e 47/47 on local Postgres and on demo mode.

## Round 66: sign-up in two short steps
- Register was one long page (about 12 fields plus two consents). Like Hinge/Bumble onboarding, it is now **two steps** with a progress bar ("Step 1 of 2 · About the profile", then "Your account"): step 1 who and when (gender, looking for, who is creating it, name, date of birth), step 2 phone, email, password and consents. "Next: your account" checks step 1's fields first ("Please fill in everything on this step first." and focus on the first gap); "Back" returns without losing anything. It is still one form and one server action, so nothing changes on the server.
- If the server refuses a step-1 field (e.g. a 19-year-old man, the legal-age rule), the form opens step 1 again with the message beside the field.
- Without JavaScript, both steps show as one page, as before (a `<noscript>` style), and the step labels come back.
- Home on phones: "Create free profile" and "Look around first" are full-width, equal buttons (they were two different widths).
- e2e: the sign-up checks press Next between steps, and assert that step 2 will not open while step 1 is empty: 47/47.

## Round 67: membership UPI block on phones
- The UPI ID no longer breaks mid-word in a squeezed two-column box. Label above, value below, and
  the ID breaks only at the "@" when it has to, with Copy beside it (or under it on a 320px phone).
- "Open UPI app" is a full-width large button on phones. Step 1 now says "pay ₹499 to the UPI ID below"
  (en + hi) instead of repeating the long ID inside the sentence.
- e2e: the "only my matches" check waits for the card text after the page transition (it flaked once
  by reading the card mid-transition). Local e2e 47/47, demo e2e 47/47, unit 28/28, build OK.

## Round 68: tidier "My PremSetu" actions
- Your profile card: "Edit" and "View" are now two matching buttons with icons (View used to be a bare
  link that sat lower than Edit).
- Matches: on phones, Call and WhatsApp sit in one row under the name, lined up with it, with WhatsApp
  filling the row, instead of floating right on a half-empty line. Desktop is unchanged.
- Local e2e 47/47, unit 28/28, build OK, no overflow at 320px.

## Round 69: profile page on phones
- The empty ~100px band above the "Send interest" card is gone: the spacer that keeps the floating
  button from covering content now sits at the very end of the page.
- Profile details are a two-column grid on phones (Age | Lives in, Education | Work…), so the three
  detail cards are about 40% shorter. Tablet and desktop keep one column per card.
- Local e2e 47/47, lint and build OK.

## Round 70: "How it works" stepper on phones
- On phones the three tall "How it works" cards are now a connected stepper (icon, a soft rose line to
  the next step, numbered title, text): same words, about 330px less scrolling. Tablet and desktop keep
  the three cards.
- Profile details: a short value ("31") no longer floats to the middle when the value beside it wraps.
- Tried and dropped: pairing short fields two-to-a-row in the profile editor. Real values such as
  "A brother or sister", "Non-vegetarian" and "Jammu and Kashmir" got cut off at 390px.
- Dark-mode axe scan: 0 serious issues on every page (including received interests, the match screen
  and two-step sign-up). Local e2e 47/47.

## Round 71: quick filters on Browse
- Under the filter bar there is now one scrolling row of chips, like Airbnb or Zomato: filters that are
  on come first (filled, tap × to remove), then one-tap suggestions (outlined, +): "In <your state>",
  "With photo", and for members "Active lately", "Vegetarian" and "Never married".
- Suggestions hide when nothing matches, so they never lead into an empty page. "Active lately" also
  shows as a removable chip when it is on (before, the sort could only be undone in "More filters").
- On phones the row scrolls sideways inside the page (no page overflow at 320px); from tablet up it wraps.
- e2e: the activity-sort check now also covers the quick filters (member sees "Active lately", tapping
  "With photo" turns it into a removable chip, visitors don't get the member-only one). 47/47.

## Round 72: crop your photo, and big phone photos now upload
- **Bug fixed:** Next.js server actions accept only 1 MB by default and nothing raised it, so a normal
  3–6 MB phone photo would most likely have failed to upload. Two fixes:
  - The photo picker now opens a **4:5 crop frame** (the shape cards use): drag to position, zoom slider,
    arrow keys to nudge, a rule-of-thirds guide. The crop is drawn in the browser and replaces the chosen
    file with a 960×1200 JPEG, about 0.4 MB even from a 9.8 MB / 4000×3000 test photo. It also drops
    EXIF data, so a phone's GPS location never reaches our storage.
  - `next.config.ts` raises the server-action limit to 6 MB for people without JavaScript (the server
    still refuses photos over 5 MB with a clear message).
- Same picker for the main photo and "More photos". Hint text updated (en + hi).
- Tested with a real 9.8 MB JPEG on a 390px phone: crop, zoom, drag, upload, "Photo saved".
  e2e: the photo check now also asserts the crop frame shows and the file becomes a JPEG. 47/47.

## Round 73: membership page leads with the paid plan on phones
- On phones the Member plan (price, benefits, pay button) now comes before the Free plan, so the pay
  button is on the first screen after the heading, as on most app paywalls. Tablet and desktop keep
  Free | Member side by side.
- The pay / "Pay by UPI" / "Create your profile first" buttons may wrap (`btn-wrap`), so longer Hindi
  labels and 320px phones never clip.
- Local e2e 47/47.

## Round 74: a "next steps" checklist for new members
- A brand-new account used to open on a wall of empty states: 0 / 0 / 0 tiles, then empty Matches,
  Interest received and Interest sent boxes. Now, while the profile is not live yet and nothing has been
  sent or received, My PremSetu shows one **"Your next steps"** checklist instead (like the onboarding
  lists in Hinge or LinkedIn):
  1. Finish your profile and send it for review ("3 of 9 details added", with the button)
  2. Tell us who you are looking for
  3. We check your profile (explains the wait once it is sent)
  4. Meet people (what membership adds)
  Done steps get a green tick and are struck through; the current step is highlighted.
- The profile card no longer repeats the progress bar and "Complete your profile" button in that state,
  and the empty boxes come back as soon as there is any activity or the profile goes live.
- Hindi for every new line. The e2e check for a just-submitted profile now asserts the checklist
  (step 1 ticked, review explained, no empty boxes). Local and demo e2e 47/47.

## Round 75: settings that save themselves
- Account and privacy: "Who sees my photo" and the email switch now save the moment you change them,
  as phone settings do: a short "Saving…" and then the green "Saved" notice. No separate Save button.
  Without JavaScript the Save buttons are still there (`components/auto-save.tsx`).
- "Who sees what" is now a stacked list with an icon per group (Anyone, Members, Your matches, Never
  shown) instead of a squeezed two-column table on phones.
- e2e: the "only my matches" check now asserts there is no Save button and that choosing the option
  alone saves it. 47/47 (axe in light and dark included).

## Round 76: "Chandigarh, Chandigarh" and the match buttons
- Places read "Chandigarh" or "Delhi" once when the city and state share a name, instead of
  "Chandigarh, Chandigarh" (cards, profile header, profile details). New `placeText()` in `lib/fields.ts`
  with a unit test (unit 29/29).
- "It's a match!": on phones Call and WhatsApp are now a matching full-width pair instead of two
  different-width pills hugging the left.
- Local e2e 47/47.

## Round 77: design review of My PremSetu and Browse
Rendered at 390 / 768 / 1440 px and reviewed (purpose, hierarchy, consistency, states):
- **Fixed (must):** an interest waiting for your answer is the one urgent thing on My PremSetu, but it
  sat below the whole profile card (below the fold on phones and desktop). It now comes first, right
  under the counters.
- **Fixed (should):** "Hide my profile" looked as important as Edit/View. It is now a quiet text button
  with an icon at the bottom of the profile card.
- Seen and fine: stat tiles, quick filters, card grid at all three widths.
- Local e2e 47/47.

## Round 78: review of the profile page, shortlist, home and login on desktop
- Rendered at 1280–1440 px: profile page (sticky interest panel, prompts, "in common"), shortlist,
  home hero and login all hold up; nothing structural to change.
- Copy: the empty shortlist told people to press "Save to shortlist", but most saving happens with the
  heart on a card. It now names both (en + hi).

## Round 79: Decline asks once more
- A received interest can't be re-opened once declined (the database only lets the receiver answer a
  pending interest, and loosening that for an "Undo" would change the security model). So Decline is
  now a two-tap button: the first tap turns it red and says "Yes, decline" for 4 seconds; the second
  sends. Accept stays one tap. Without JavaScript it works as before. (`components/confirm-button.tsx`,
  used on My PremSetu and on the profile page.)
- e2e (demo): one tap on Decline shows "Yes, decline" and the interest is still waiting. Local and
  demo e2e 47/47.

## Round 80: friendlier 404 and error pages, in Hindi too
- The 404 page now follows the language setting (it was English only).
- The error page ("Something went wrong") gets the same look as the 404 (gradient icon, two buttons)
  and follows the page language.
- New `app/global-error.tsx`: if the root layout itself ever fails, people see a branded page in English
  and Hindi with "Try again" and "Home" instead of Next.js's bare default.
- Seen: the Hindi 404 at 390px (status 404 kept). Not seen rendered: the two error pages, because
  nothing in the app can be made to throw on purpose; they are checked by type check, lint and build.
- Local e2e 47/47.

## Round 81: Admin on a phone
- The six counts are a compact 3-column row on phones (was two columns, a whole screen). "To review",
  "UPI to check" and "Open reports" light up when not zero and jump to their list when tapped.
- Team accounts (admin, no profile of their own) get a 2-tab bar, **Admin** and Browse, instead of
  member tabs (For you / Saved / Profile) that led to "no profile" pages.
- Local e2e 47/47 (admin checks and axe included).

## Round 82: after sending interest
- The "Interest sent" panel on a profile now offers **See more people** (to Browse), so sending interest
  is no longer a dead end.
- Interest you sent (My PremSetu) shows how long ago each was sent ("Chennai · 2 days ago"), and the
  Waiting · Withdraw row lines up under the name on phones like the match row.
- Local e2e 47/47.

## Round 83
- Checked the phone menu signed in and out: it's clean, so no change.
- Register: tapping "A man" or "A woman" now pre-picks the likely "Looking for" answer (bride or groom), which saves a tap. A choice the person already made is never overwritten.

## Round 84
- /me on desktop: the right-hand column (Membership, Account) now stays in view while the longer main column scrolls.
- Checked /me, /me/saved and /membership in dark mode on phones and on desktop: no problems found.

## Round 85: live "people fit this" count on preferences
- /me/preferences now shows "N people fit this right now" under the choices. It updates about a third of a second after each change, like the results count on a shopping filter sheet, so nobody saves a search that matches no one.
- With 0 matches it turns red and suggests a wider age range. If the From age is above the To age, it shows that message before the person tries to save.
- The count runs as the signed-in person (`countForPrefs`, RLS-bounded, read-only server action `prefsCountAction`, same rules as the suggestions). Members count approved full profiles; non-members count only the public cards they can already see, so it reveals nothing new.
- e2e: the preferences check now asserts all three states: the age message, no one, and some people.

## Round 86: "Show 5 people" on Browse
- The Browse filter button now says how many people the current choices would show ("Show 5 people", "Show 1 person", "No one fits yet") and updates while filters change, before the person presses it, like Airbnb's filter sheet. Same idea as Round 85's preferences count.
- `components/live-show-button.tsx` + `browseCountAction` reuse `browse()` exactly, as the visitor (signed out → public cards only; non-members → no member-only filters), so it can't count anything the results page wouldn't show. Without JavaScript it's a plain submit button that shows the current total.
- e2e: "member filters narrow the results" also checks that the button matches the results, then follows a diet change live.

## Round 87
- Reviewed the profile page as a member, the signed-out home page on desktop, and the editor on a phone. All are in good shape.
- Prompts editor: each answer shows a live "90/200" counter, which turns rose near the limit (the same pattern as the interest note). A question already used in one slot is greyed out in the others, so the "same question twice" error can't happen from the UI any more (the server check stays).

## Round 88: warn before sending contact details; one Send button at a time
- "About you", prompt answers and the interest note now warn while typing when the text looks like it holds a phone number, email or social handle. It's the same rule the server uses, now in `lib/contact-check.ts` (no zod there, so it's light in the browser; `lib/validation.ts` re-exports it). The server check is unchanged and still the one that counts.
- Profile page on phones: the floating "Send interest" bar fades away once the real interest form is on screen (`components/sticky-act.tsx`, IntersectionObserver, `inert` while hidden). Before this, two "Send interest" buttons stacked on top of each other.
- e2e: the note check waits for the live warning before checking the server refusal.

## Round 89
- Checks: the new strings fit at 320px in Hindi with no overflow. axe (dark and light) is clean in every new state: preferences at 0, the contact warnings, Browse "No one fits yet". The match moment after accepting is already strong, so it's unchanged.
- Account settings: the auto-save "Saving…" status no longer holds an empty row at the bottom of the Photo and Emails cards (it's for screen readers only now; the page still shows "Saved" after the save).
- Looked at, not changed: the shared i18n chunk (English and Hindi together) is about 28 KB gzipped on every page and cached after the first visit. Splitting it per language would save about 14 KB, which isn't worth the risk now.

## Round 90: decide on an interest from the list
- Interests waiting for an answer on /me now show the sender's religion and work, plus "in common" chips (same place or same religion), so a yes or no can be weighed without opening the profile first, like Hinge's Likes list. Only public-card facts on both sides (`profile_cards` via `myInterests`), so it reveals nothing new.
- e2e: when Kavya (Hindu) sends interest to Rohan (Hindu), the received card must show "Hindu" in common.

## Round 91: Brides / Grooms switch for visitors
- Browse for people without a profile of their own (signed-out visitors, the admin) now opens with an "Everyone · Brides · Grooms" switch, the first question on any matrimony site. It's a `seek` URL parameter, kept by the filter form and the chips. Signed-in people with a profile still always see whom they seek, and `seek` can't override that. RLS is unchanged.
- Bug fixed along the way: after following a link to other filters (a chip or the new switch), the "Show N people" button kept the old count. It's now keyed by the query string.
- e2e: new check "visitors can pick brides or grooms on Browse": 48/48.

## Round 92: quick search on the home page
- Signed-out visitors get a search bar right under the hero: Looking for (a bride or a groom) · age from · age to · religion → Search. It's the first widget on most Indian matrimony home pages. On desktop it sits on the fold line; on phones it's a compact card under the buttons. It's a plain GET form to `/browse` (it uses Round 91's `seek`), so it works without JavaScript.
- Checks: no overflow at 320px, e2e 48/48 (axe covers the home page).

## Round 93: the logo takes members home to "For you"
- Signed in with a profile, `/` now goes to `/me` ("For you"), so the logo works like an app's home button and members no longer get the sales pitch ("₹499 once…") after paying. Visitors, search engines and the admin (no profile) still get the home page. The installed app already opened at `/me` (`manifest.start_url`).
- Checked the Round 92 search bar in dark mode and in Hindi: both fine.
- Checks: local e2e 48/48, demo e2e 48/48.

## Round 94: "Saved" on desktop; header fixed at tablet width
- Desktop has no tab bar, so the header now has "Saved" (the shortlist) next to "Browse profiles" for anyone with a profile. That matches the phone tabs.
- Bug fixed: between 768 and 1023px, the signed-in header was wider than the screen (874px at 768: the page scrolled sideways). Phones and tablets now use the compact menu up to 1024px, and the full header starts at `lg`. Checked at 768, 1024 and 1100 in English and Hindi, signed out, as a non-member, a member and the admin: no overflow.
- e2e: the "no page wider than a phone" check also checks /browse and /me at 768px, signed in.

## Round 95: tablet pass
- Looked at /me, /browse and a profile at 768px: the layouts hold.
- Profile page on tablets: the floating "Send interest" no longer hovers about 75px up, where a tab bar would be (tablets have none). It sits 24px from the bottom, centred, at most 28rem wide.
- The menu button shows a rose dot (and says so in its label) when an interest is waiting for an answer. Tablets have no tab bar and now use the menu (Round 94), so without it the "1 waiting" badge was hidden until the menu was opened.

## Round 96: tablets get the app layout
- Below 1024px, signed in, PremSetu now acts as one app: compact header menu (Round 94) plus the bottom tab bar (For you · Browse · Saved · Profile), now shown on tablets too and centred at most 36rem wide. Before this, tablets had neither tabs nor header links.
- Everything placed above the tab bar follows the same `lg` breakpoint: the floating "Send interest", the editor's sticky Save bar, toasts.
- Round 95's menu dot is gone again: the "For you" tab badge already shows waiting interests wherever the menu is used.
- web/CLAUDE.md updated (the tab bar shows below `lg`). e2e 48/48.

## Round 97
- Sweep after Rounds 85–96: no overflow at 320px; dark axe clean on every page (visitor, member, admin). Walked through sign-up as a new user on a phone: the welcome editor and checklist read well.
- Header for the team account (an admin with no profile): no "Membership" link (it can't buy one) and no "My PremSetu" pill (it led to a "no profile" notice). It shows Browse · Admin · Log out, and the phone menu matches.

## Round 98: cards say where you stand
- Browse and the shortlist mark people you already have an interest with: "Interest sent", "Waiting for you" (they sent you one) or "Matched" (green), right under the facts. You no longer need to open a profile to remember. The state comes from your own interests under RLS (a subquery on `interests`); visitors get `null` without touching that table.
- e2e (demo): Rohan's Browse shows Aditi as Matched and Harleen as Waiting for you. Local 48/48, demo 48/48.

## Round 99: profile link previews
- A shared profile link (`/p/<id>`) now shows a proper preview in WhatsApp and other chat apps: a card with the person's
  initials on their colour, "Name, age", place, religion · work and a "Checked by the PremSetu team" pill.
- Built only from public-card facts (`viewProfile(null, id)`): never the photo, surname, phone or anything members-only.
- Hidden, in-review, unknown or invalid profiles get a generic PremSetu card, so a link never reveals more than the page.
- Page title and Open Graph text follow the same rule ("Aditi, 27 · PremSetu").

## Final checks (18 Dec, ~10:45 IST, after Round 99)
- tsc, eslint, unit 29/29, `next build`, RLS tests 60/60 (`npm run test:db`), e2e 48/48 against the local Postgres build and 48/48 against demo mode.
- No new migrations since Round 58. The "Needs you" list above (after the 17 Dec final checks) still holds, plus:
  9. **Vercel body limit**: Vercel functions accept at most 4.5 MB per request. Phone photos are cropped to under 1 MB in the browser, so normal uploads are fine; only the no-JavaScript upload path can hit the limit.
  10. **Link previews (Round 99)** are drawn by `next/og` at request time. It uses its bundled font; if a preview ever shows blank boxes for Hindi or emoji, that is the font fetch being blocked, not a data leak.

## Round 100: the phone tab bar marks the right section
- On phones, Account and privacy and Your preferences lit up "For you" (they live under `/me`). Like Instagram's profile tab, which covers its settings, **Profile** now owns Edit profile, Account and Preferences (`also` paths on a tab; the longest match still wins, so Saved stays Saved).
- e2e: the 360px check now also asserts the marked tab on /me/account, /me/saved and /me: 48/48.

## Round 101: Vercel launch with no environment variables
- **The demo deploys with zero env vars.** On Vercel (`VERCEL` set), with no `DATABASE_URL` and not Supabase mode, `lib/env.ts`
  switches on the demo by itself: in-memory database, `PREMSETU_DEMO=1`, the public demo session secret, and the same
  never-real UPI ID as `start:demo`. Setting `DATABASE_URL` or `PREMSETU_MODE=supabase` turns all of it off; locally nothing changes
  (a missing `DATABASE_URL` is still an error). Steps for you are at the top of this file.
- `siteUrl()`: links, share previews, robots and sitemap use the Vercel address (production address on production) unless `SITE_URL` is set.
- `web/vercel.json` also pins the output directory (`.next`), so a leftover "public" override in the dashboard can't break the build.
- Two bugs that would have hit the Vercel demo, found by running the build the way Vercel does (`VERCEL=1`, no env vars):
  - The test gateway sent its checkout link as `<SITE_URL>/pay/mock/…`; it is now a path on the same site, so it works on any host.
  - The test "Pay" button called our own webhook over HTTP. On Vercel that request can reach a different server instance,
    whose in-memory database has never seen the order. It now runs the same signature check and `applyVerifiedPayment` in-process.
    The webhook route is unchanged (the forged-webhook check still passes).
- Checks: tsc, eslint, unit 29/29, build; e2e 48/48 on `start:demo`; 44/48 in the Vercel simulation (the 4 are the email-outbox
  checks, which look in the project folder while on Vercel the outbox goes to the temp folder; the demo sends no real email anyway).
  No database changes, so the RLS tests were not re-run.

## QA pass (after Round 101)
- e2e 48/48 on demo mode covers sign-up, browse, interests, accept → match → numbers, profile, Hindi, dark mode, 320/360/768px.
- Looked at screenshots: /me, /browse, /me/saved, /me/account at 390px; /me and /browse at 1440 in dark; home, register, login
  at 390 in Hindi; a profile and the editor at 390 in dark Hindi; home and browse at 1440. Nothing broken and no sideways scroll.

## Round 102: quieter "no photo" marker on cards
- Every card without a photo had a full-width "No photo yet" pill, and in the demo that's every card (8 on the home page). It's now a
  small round camera-off icon in the corner (with a tooltip and screen-reader text). Locked photos keep the full pill ("Photo for
  members" / "Photo after you match"): that one tells people what membership or a match unlocks.
- e2e 48/48 (demo).

## Round 103: a match keeps "Call or WhatsApp" in reach on phones
- On a matched profile the number sat at the very bottom, below every fact. Phones now get the same floating button as "Send
  interest": **Call or WhatsApp Aditi**. It scrolls to the match panel (not straight to `tel:`), so the safety line next to the
  number is always seen first, then steps aside like the interest button (English + Hindi).
- Checked at 390px as Rohan on Aditi's profile. e2e 48/48 (demo), unit 29/29.

## Round 104: real faces for the sample people (illustrated), calmer placeholders, a new hero
- **Sample profiles now have portraits.** Twelve original illustrations (drawn in code by `scripts/demo-portraits.mjs`,
  960×1200 WebP, ~30 KB each): different communities, skin tones and dress (saree, kurta, turban, hijab, jhumkas, gajra).
  They are illustrations on purpose: the demo's people are fictional, so no stranger's face is passed off as a member.
  They go through the real photo rules (`demo-seed.sql` sets `photo_path`; `readPhoto` serves the bundled file in demo
  mode only): visitors and non-members still see the locked card; members see the portraits on Browse, For you and profiles.
- **Placeholder without a photo**: the rainbow gradient + white initial is gone. Now a muted paper tone (six earthy
  colours) with a thin window-arch outline and the initials in the heading font. Same for avatars and link previews.
- **Home hero**: the fanned gradient cards, floating "glass" chips and sparkle badge are replaced by three arched
  jharokha windows with illustrated people on a sandstone sill carrying "रिश्ता नहीं, जीवन का सेतु". Shown on phones
  too (they had only a row of initial bubbles). Images through `next/image` (AVIF/WebP, sized). The hero lost its
  pink/orange glow background.
- e2e: the dark-mode check still expected a first visit on a dark phone to open dark; since "light by default" it now
  checks that, then that Auto follows the system, then axe in dark. 48/48 on demo. Unit 32/32. `CREDITS.md` added.
- Stock photos (Unsplash/Pexels) could not be fetched from this session; see "Needs you" at the end of this run.

## Round 105: English pages download 116 KB of fonts instead of ~300 KB
- Measured the live home page on a throttled phone (Lighthouse, mobile): 87, first paint 1.2–2.6 s. Six font files loaded on
  an English page: Mukta (the Hindi font, ~130 KB) only because of a few Devanagari words (the हिंदी switch, the hero sill,
  the footer tagline), and Fraunces' and Jakarta's latin-ext files (59 + 22 KB) only for the ₹ sign.
- Now Mukta joins the font stack only on Hindi pages (`html:lang(hi)`); on English pages those few words use the phone's own
  Devanagari font (every Android/iPhone/Windows has one). A tiny `PS Rupee` face draws ₹ from a system font. English pages
  fetch two font files (Fraunces + Jakarta latin, 96 KB); Hindi pages still get Mukta.
- The hero text no longer fades in from transparent (it is the largest paint).
- Local mobile Lighthouse: performance 86 → 93, first paint 2.3 s → 0.9 s. (Lighthouse's simulated LCP stays ~3 s; the
  real trace shows the largest paint at the same moment as the first, 216 ms.) e2e 48/48.

## Round 106: home page sections that looked like a template
- Removed the "facts strip" (₹499 · 1 day · All · 0 in gradient text): it repeated the hero's three ticks and the price section.
- How it works: no more three cards with icon tiles and ghost numbers. Now a big Fraunces numeral (01, 02, 03, in the logo's
  saffron ink, large text only) over a thin rule and the words, like a printed card. Phones: numeral beside the text.
- Privacy section: icons sit in thin outlined circles instead of gradient tiles.
- Price card: a plain 2px rose border instead of a gradient frame with a glow.
- Closing call to action: the rose-to-orange gradient banner with concentric circles is now a sandstone panel (same as the
  hero sill) with two more illustrated people in arched windows (desktop), dark text and the normal rose button.
- e2e 48/48, unit 32/32.

## Round 107: fewer decorations on the signed-in screens
- "For you": the section headings (Interest you received, What to do next, Suggested for you, Matches, Interest you sent)
  lost their pink icon tiles and are now set in the heading font. The profile page's "What you have in common" lost its
  gradient icon. Real apps don't put an icon square in front of every heading; the content carries the colour now.
- Demo login: the one-tap sample accounts show the people's illustrated portraits instead of initial bubbles
  (`public/art/rohan|aditi|arjun.webp`); the team account keeps its initials.

## Round 108: dark-mode sandstone, and the last glowing blobs gone
- Bug from Round 104/106: the hero sill and the closing panel stayed light in dark mode (`dark:` classes don't follow this
  site's theme cookie). They now use new tokens `--color-sand`, `-ink`, `-muted`, `-edge`, set in the light theme and in both
  dark blocks.
- `.bg-glow` (login, sign-up, membership, 404, error pages) is now a soft blush wash fading into the page, instead of two
  coloured radial blobs. The blurred rose/orange circles on the login side panel and the profile "Full profile for members"
  card are gone; that card's heading uses a plain lock icon. The membership plan card has a solid rose border (no glow frame).
- "For you": the "See everyone" tile next to a short suggestion row is a quiet dashed tile, not a gradient card.
- e2e 48/48.

## Round 109: two slogans replaced with plain facts
- "Private by design, not by a setting" → **"Who sees what"**, with a lead that says exactly that: visitors see a first name,
  age, city, religion and work; members see the full profile; the phone number waits for a yes from both sides.
- "Your story could start this week." → **"Make the profile tonight. Show your parents tomorrow."** (Hindi: "आज रात
  प्रोफ़ाइल बनाइए, कल मम्मी-पापा को दिखाइए।"). Specific to how families actually use a matrimony site.
- Checked the home page in Hindi at 390px: Mukta loads there, the hero, sill and closing panel read well. e2e 48/48, unit 32/32.

## Round 110: sparkles out
- Looked at a profile as a visitor (390px) and as a non-member (1440px): layout fine; the "What members see" list used ✨
  sparkle icons as bullets, the stock "AI feature" mark. Now plain rose checks. Also removed sparkles from the "in common"
  chips on For you and from the note composer's "Ideas" label; the religion fact in "What you have in common" uses a flower.
- e2e 48/48.

## Round 111: live check after Rounds 104–110
- Live Lighthouse (mobile, simulated 4G): home 87 → **94** (LCP 3.6 → 2.1 s), Browse 89 → 91, login 93; desktop home 100.
  Accessibility, best practices and SEO 100 everywhere. What's left is ~250 ms of React hydration; not worth chasing now.

## Round 112: less of a placeholder wall for visitors
- Home "People on PremSetu": one row of four people instead of two rows of eight identical locked cards ("See everyone"
  is right there).
- Browse for visitors and non-members, from tablet width up: the locked photo frame is 6:5 instead of 4:5, so a screen
  shows more people and fewer empty frames. Members (who see photos) keep 4:5; phones keep 4:5 (the lock label needs the room).
- The placeholder's arch is anchored at the top, so it keeps its shape in any frame.
- e2e 48/48.

## Round 113: Safety, 404 and error pages
- Looked at About, Safety and Sign-up on a phone. About and Sign-up read well.
- Safety tips: the gradient number badges are now printed numerals (01–06, same style as "How it works"); the cards no
  longer lift on hover (they are not links).
- 404 and error pages: the glowing gradient circle with a floating icon is now a small sandstone window arch with the icon
  inside (`components/arch-frame.tsx`, uses the sand tokens, so it works in dark mode).
- Left as is on purpose: the "You are a match" celebration on a profile (confetti, hearts). That moment earns it.
- e2e 48/48.

## Round 114: the link preview matches the new home page
- The picture WhatsApp shows for a shared PremSetu link (`app/opengraph-image.tsx`) had three fanned gradient tiles with
  letters. It now has the hero's three arched windows with the illustrated people on a sandstone sill ("Every family. Every
  community."), on a plain page background. The art is embedded from `public/art/og/*.png` (next/og can't read WebP).
- Profile link previews keep the person's initials (never a photo, by design since Round 99), now on their muted tone.
- Looked at the profile editor on a phone: fine.

## Round 115: membership page gets to the point on phones
- Signed in with a profile, the "Free ₹0" card is hidden below `md`: those people already have the free plan,
  and on a 390px phone it pushed the member card and UPI payment a full screen down. Desktop keeps the side-by-side
  comparison; signed-out visitors still see both.

## Round 116: About page and card facts
- About: the three arched illustrated windows from the home page sit beside the heading (below it on phones), and
  "How it works" is a numbered list with Fraunces numerals over hairlines (same look as Safety tips) instead of bullets.
- Profile cards: facts are joined with a no-break space before the dot, so a wrapped line no longer starts with "·".

## Round 117: the site explains the whole service on its own
Requested from another chat: make the website carry the marketing, with no names, contacts, member data or figures.
- New shared story blocks (`components/story.tsx`, copy `st.*` in English and Hindi): the problem (relatives / big
  websites / local bureaus), Setu Verified (ID and address proof, live photo matched to the ID, call with a parent or
  guardian, optional home visit, and what we never do), five steps (Register, Verify, Shortlist, Meet, Rishta), meeting in
  person with a personal adviser option, privacy and consent (with the government guidance line), referrals and stories
  shared only with permission.
- Home: new headline "Rishtas you can trust, close to home.", new tagline रिश्तों का प्रेम सेतु (hero sill and footer), then
  the story in that order with a call to action after each part. Removed: sample profile cards, the profile count and the
  price (the membership card now has no figure; the FAQ points to the membership page for the price).
- New pages: `/how-it-works` (five steps in detail, each with its own link; three ways to register; adviser; final CTA) and
  `/verified` "Why PremSetu" (problem, Verified, meeting in person, privacy and consent). In the header for visitors, the
  footer and the sitemap.
- e2e: home check now asserts the story and that the home page shows no member names or price; approved cards are checked
  on Browse; the new pages join the overflow and axe scans (light and dark). 48/48.
- Note: the copy promises office and village-camp registration, ID/address checks, a live photo, a parent call, home visits
  and an adviser. The app does not collect ID documents; these are offline team processes and must really happen before launch.

## Round 118: new logo, new tagline, a lighter home page
Requested by the owner after a review: change the logo and tagline, remove the hijab illustration from the home page,
less text and more taps, real-looking sample photos.
- **Logo**: the owner's own logo (couple over a bridge, heart and infinity knot, lotus, "Prem Setu / MATRIMONY",
  रिश्तों का प्रेम सेतु), cut from the slide he sent. `public/brand/`: emblem (transparent), full lockup on white,
  PWA icons (any + maskable), `app/icon.png`, `app/apple-icon.png`. Header and footer use the emblem with "Prem Setu /
  MATRIMONY" set in Fraunces; on dark the emblem sits on a small white disc. Old SVG mark and the generated icon routes
  are gone.
- **Colours** follow the logo: purple (#5b2d8e, ink #482868) with gold (#c9973f) and the tagline red (#a8323a), in light
  and dark. Token names stay (`rose` now means the brand purple).
- **Tagline**: "Two families. One bridge of love." / दो परिवार, एक प्रेम सेतु। with रिश्तों का प्रेम सेतु above it.
  Other options considered: "A bridge of love between two families" (now the sign-in panel line), "Where two families
  become one", and the old "Rishtas you can trust, close to home."
- **Home art**: the hijab illustration is replaced by another illustrated person (rohan, aditi, karan). The site stays
  for every community (FAQ, religion chips in quick search).
- **Home page, less reading, more tapping**: quick search is now a Bride/Groom switch plus religion chips; "How it works"
  is a five-step tap-through; Setu Verified is four icon tiles that open on tap; privacy is a Visitor / Member / Match
  toggle that shows what each can see; membership is one compact card; FAQ cut to four; the problem, meet-in-person and
  referral blocks moved off the home page (still on /how-it-works and /verified). English and Hindi.
- Link preview (`opengraph-image`): the logo on a white card beside the tagline and three short lines, no people.
- **Blocked: photo-real sample portraits.** No image generator this session can reach works (Higgsfield has no credits,
  the Vercel AI Gateway refused the credential, other image hosts are blocked here). Sample profiles keep the drawn
  portraits. Real people's photos are never used as sample members.

## Round 119: How it works and Why PremSetu, tap instead of read
- /how-it-works: the five steps are an accordion (step 1 open); each shows its one-line summary, and the detail and its
  link open on tap. The three ways to register are compact icon rows. The adviser box in "meet in person" opens on tap.
- /verified ("Why PremSetu"): the problem is now four small cards (relatives, big websites, local bureaus, PremSetu)
  with Trust / Choice marks; tap one for the why. The four checks open one at a time inside the gold certificate. The
  privacy band uses the same Visitor / Member / Match toggle as the home page, with three short promise lines.
- Closing panel on story pages is the purple band from the home page.
- Footer logo: the white disc behind the emblem was sized from the column width (percent padding) and came out huge on
  phones; it now takes padding from the logo size.

## Round 120: My PremSetu as three tabs; language switch that survives a new release
- /me: the three counts (Matches, Waiting for your answer, Interest you sent) are now tabs, and only the tapped list
  shows. It opens on "Waiting" when someone is waiting, otherwise on Matches; /me#matches-h etc. open that tab. Arrow
  keys move between tabs. The page went from five stacked boxes to tabs, your profile, and suggestions.
- हिंदी / English switch: was a server action, which failed ("Something went wrong") on a page opened before a new
  version went live. It is now a plain form post to /api/lang (same-site redirect only), so it always works.
- e2e updated for the tabs (open the Matches tab before checking it; Hindi check uses the tab label).

## Round 121: one-tap choices instead of dropdowns
- Sign-up: "Who is creating this profile?" is a row of chips (Myself, A parent, A brother or sister, A relative, A
  friend) instead of a dropdown.
- Edit profile: marital status, created by, family type, diet and manglik are chips too ("Prefer not to say" stays a
  chip where it was allowed). Long lists (religion, state) stay dropdowns. A profile with no marital status yet
  starts on "Never married", as the dropdown did.
- Membership: the two paragraphs about payment and refunds fold away under "How payment and refunds work".

## Round 122: profile page, less to read
- /p/[id]: the three "Details" boxes open on tap (the basics open first, the others show how many facts they hold).
  The glance chips at the top already say most of it.
- Note to send with interest: the hint under it is one short line.

## Round 123: About, Safety and Contact in Hindi, shorter and tap-first
- The three pages were English only. They now follow the language switch.
- About: two short lines on why we started and five "what you can count on" tiles instead of a numbered essay.
  The price figure is gone from this page (it stays on Membership). The "Who runs PremSetu" box is word for word as before.
- Safety: six tips fold open on tap (the first, "Never send money", starts open). The report box has buttons for
  Contact us, 112 and 1930.
- Contact: email and phone cards are whole tap targets. The grievance-officer legal text sits behind one tap and
  stays in English, since it quotes the law.

## Round 124: placeholder pictures sit quietly in dark mode
- The arch-and-initials placeholders (profile cards, profile page, avatars) used light paper tones even in dark mode,
  so a big pale box glowed on the dark page. They now switch to deep tints with light initials. Same six tones per
  person, picked by CSS, so there is no flash and the share preview keeps the light ones.
- Profile page for visitors: the locked picture is shorter on phones (16:10 instead of 4:5), so the name and
  "what members see" come up without scrolling.

## Round 125: compare shortlisted people side by side
- `/me/saved` now has a "Compare side by side" box when two or more people are saved: tap chips to pick two or three names, press Compare.
- The compare view shows one column per person (photo or initials, name links to the profile) and short rows: age, place, religion, work, and for members also education, height, mother tongue, diet, family and marital status.
- Values that match your own profile are tinted, with a small legend; non-members see the public facts plus one line saying members see more.
- Only people on your own shortlist can be compared (checked in the database query under RLS), at most three.
- English and Hindi.

## Round 126: shortlist survives on the live demo
- Found on the live site: saving Priya and Sneha from /me showed "Saved", but /me/saved then said the shortlist was empty.
  The Vercel demo keeps its database in each server instance's memory, so the next request can land on an instance that never saw the save.
- Fix (demo only, `lib/demo-shortlist.ts`): each save or unsave also keeps the visitor's shortlist in a cookie (tied to that account),
  and before the shortlist, hearts or a profile are read, the copy is put back with one insert limited to the same rule as the RLS policy.
  A real database (`DATABASE_URL` or Supabase mode) never reads or writes this cookie.
- Checked the restore query on the demo database: allowed people come back, a profile the account may not save is skipped.
- Other demo writes (interests, profile edits) still live per instance; the demo banner already says changes get wiped.

## Round 127: a shorter Account and privacy page
- `/me/account` showed eight open boxes and a jump bar. Now the settings people change sit on top (who sees my photo,
  emails, light/dark), and five rarely used parts are tap-to-open rows with a one-line hint: Who sees what, Blocked
  (shows the count), Password, Download my data, Delete account (red icon). The jump bar is gone because the page fits.
- Old links still land: `#photo-vis` and `#email` are open sections, and `#who`, `#blocked`, `#pw`, `#mydata`, `#del` sit on the rows.
- English and Hindi.

## Round 128: profile editor folds into sections

- /me/edit: the five parts of the details form (basics, religion and family, where you live, education and work, about you) are now tap-to-open rows. Each closed row shows what is filled in (for example "Hindu · Hindi · Joint family · Vegetarian"), or "Not filled in yet" in amber.
- Basics starts open. Any other section opens by itself when a save error is in it or a required field in it is empty, so new members still see what is left and finished profiles see a short list.
- The to-do chips at the top still jump to their field: a click opens the section around it first.
- Closed sections still send their fields, so saving works the same.
- Fix: /me/account still showed an old open copy of the blocked list above the new folds; removed.

## Round 129: "against what you are looking for" on profiles

- A member viewing a full profile now sees a small card: age, and any religion, marital status or state they narrowed down in their preferences, each with a tick or a cross, plus "3 of 4 fit" and a link to change preferences. Nothing shows if they never set preferences.
- Pure function `prefFit` in lib/common.ts with a unit test (33 tests pass).
- Profile editor: the basics section now folds shut too once it is filled in, so a finished profile reads as five short rows.

## Round 130: one card for "in common" and "fits your preferences"; quick age ranges

- Profile page: the preferences check from Round 129 now sits inside the "What you have in common" card as a second row, so it is one card, not two. The "n of m fit" count only shows when there is more than one thing to check. Chips that fit are solid; ones outside your settings are dashed with a cross.
- /me/preferences: five one-tap age ranges (21–25, 25–30, 28–33, 30–35, 35–45) under the two age dropdowns. Tapping one sets both, marks itself as picked and updates the live "people who fit" count.

## Round 131: profile editor, last two long blocks folded

- Prompts: each answered question folds to one row with the question and the start of the answer. Empty slots, and any with an error, stay open.
- Photo: with a photo already up, the large picker now waits behind a "Change photo" button beside "Remove photo". Members without a photo still see the picker straight away.
- Checked live in light mode, English, phone size: the editor is now photo, five summary rows and three prompt rows.

## Round 132: More photos as a tile row

- "More photos" on Edit profile now shows the photos you have plus one dashed "Add photo" tile. Tapping the tile opens the picker; it stays closed otherwise.
- The hint under the heading is one short line in English and Hindi.

## Round 133: My preferences on Browse

- Members with saved partner preferences get a "My preferences" chip first in the quick-filter row on Browse. One tap sets the age range, and the religion, state and (for paid members) marital status when exactly one is saved. The chip hides once the filters already match.

## Round 134: Lighter For you page

- Members no longer get a separate Membership card on For you; a "Member" badge sits in the Account box instead (the date shows on hover). Non-members still see the join card.
- Prompts hint cut to one short line in English and Hindi.
- Browse: the screen-reader label now says "1 filter on" for a single filter.

## Round 135: Shorter locked profile card

- Visitors and non-members on a profile now see "The full profile is for members" with five short chips (Photos, Their own words, Education, work and income, Family, diet and height, Send interest) and the buttons. The paragraph that repeated the list is gone.

## Round 136: How it works fills the desktop width

- On wide screens the five steps sit on the left and "Three ways to register" sits beside them on the right (it stays in view while you scroll), so the page no longer leaves half the screen empty. Phones are unchanged.

## Round 137: Info page titles line up

- On How it works and Why PremSetu the page title now starts at the same left edge as the sections under it on desktop, instead of floating in the middle.

## Round 138: Shorter footer on phones

- For visitors on a phone, the "PremSetu" and "Legal" link lists in the footer now sit side by side, so the footer is about half as tall. The owner line is unchanged.

## Round 139: membership says "once" once
- /membership said "pay once, never renews" three times (lead, a trust chip, a card line). The chip and the card line are gone; the lead stays.
- "Refund rules in plain words" is now a link that opens the "How payment and refunds work" fold.
- Site-wide: a link to a folded section (or to something inside one) now opens that fold, on load and on same-page jumps.

## Round 140: preferences, fewer instructions
- Religion and marital status each start with an "Any" chip. It shows ticked when nothing is picked and clears the group when tapped, so the "Tap to pick. Pick none for any…" hints are gone.
- "Where they live" is a chip with a chevron, and its label counts states as you tick them.
- Lead cut to "Only you see this. We use it to suggest people." (Hindi too).

## Round 141: shortlist compare in one tap
- With three or fewer people saved, the compare chips start ticked, so Compare is one tap. Ticked chips show a check mark.
- Shortlist lead cut to "Only you see this list." (Hindi too).

## Round 142: My PremSetu suggestions header
- "Change what you are looking for" beside "Suggested for you" is now a small "My preferences" chip with the sliders icon, the same as on Browse (the long text stays as its screen-reader label).
- Check marks on ticked chips are hidden from screen readers, so a chip reads "Hindu", not "✓ Hindu".
- Checked live: Rounds 137–141 (left-aligned titles, phone footer, membership, Any chips, compare in one tap).

## Round 143: profile page action panel
- The note with an interest is folded behind an "Add a note (optional)" chip. Opening it puts the cursor in the box; it opens by itself when a note was refused.
- The note hint no longer repeats the "numbers after you both say yes" line that sits right above it.
- "Report this profile" and "Block …" have icons and chevrons like the other folds, instead of bare triangles.
- Photo links use a plain number as their version tag, not a long date string.
- e2e script opens the note fold before typing (not run here: no Chrome).

## Round 144: shorter sign-up and edit hints
- Sign-up: shorter lead, family hint and legal-age hint (English and Hindi). The password rule line is now read by screen readers only, since the live checklist under the box already shows the rules. Consent text is unchanged.
- Edit profile: shorter photo, about, community, "live" and to-do hints in both languages.

## Round 145: refund rules you can read at a glance
- Membership: the "How payment and refunds work" fold now shows two short lists, "Full refund if" (ticks) and "No refund if" (crosses), taken from the refund policy, with a link to the full policy. The long payment paragraph is now one line. English and Hindi.

## Round 146: "Recently viewed" on My PremSetu (new feature)
- Opening someone's profile now remembers it on your own device (first name, age, city only; one list per account, last 8).
- My PremSetu shows them as a row of tappable pills under "Suggested for you", with a Clear button. Nothing is stored on the server. English and Hindi.

## Round 147: Next profile
- Full profiles now end with a "Next profile" card (initials, first name, age, city) that opens the next person in Browse order, so members can keep going without going back to the list. Shown only to members, only on profiles of the people they're looking for. English and Hindi.

## Round 148: Account page, shorter
- Account and privacy: the photo options, the email switch and the appearance line now say one short thing each ("Shown on your profile and in lists.", "Others see your initials until you both say yes.", "Email me about interests", "To you@… First name, age and city only.", "Auto follows your device."). Hindi matched.

## Round 149: Private notes
- Profiles now have a folded "My private note" under Save and Share: four tap tags (Family liked, Ask about work, Call parents, Maybe later) and one short line. It saves as you tap or type, only on this device, never sent anywhere.
- The shortlist (Saved) shows your tags and note line under each card, so families can sort people at a glance. English and Hindi.

## Round 150: Shortlist filter by your tags
- Once you tag someone in a private note, Saved shows "Show: Everyone · Family liked 2 · Call parents 1 …" chips. Tap one to see only those people. Hidden until you tag anyone. English and Hindi.
- Account page: "Changing this needs no new review." reads clearer than the bare line from Round 148.

## Round 151: Browse one at a time
- Browse has a small Grid / One-at-a-time switch next to the count. One at a time shows the same results as big cards you swipe through on a phone (arrows on a computer). The heart and the card work the same. The choice is remembered on the device. English and Hindi.

## Round 152: one-at-a-time browse polish
- "2 / 5" counter between the arrows; the arrows dim at the first and last person.
- Arrow keys move one card when the row has focus.
- On wide screens one card sits in the middle with the next ones peeking, so the view really is one at a time.

## Round 153: larger text for families
- New A+ button in the header (a "Larger text" row in the phone menu) makes the whole site about 12% bigger, for parents reading along.
- Account page, Appearance: Normal / Large text size chips.
- Remembered for a year in a cookie the layout reads, so pages load at the chosen size with no jump.

## Round 154: "Not now" on Browse
- Each Browse card has a small "Not now" button. Tapping it takes the person out of your list on this device, with an Undo in the toast. Nothing is sent; the other person never knows.
- Above the list: "2 people set aside · Show · Bring all back". Shown cards are faded with a "Bring back" button.
- Toasts can now carry an action button (used for Undo).
- One-at-a-time view counts only the people still on screen.

## Round 155: people set aside stay out of "Suggested for you"
- 154b (small fix): the one-at-a-time counter now recounts after "Not now".
- Anyone you put aside with "Not now" on Browse is now also left out of "Suggested for you" on My PremSetu, on the same device. "Bring back" on Browse brings them back in both places.

## Round 156: "More filters" fold matches the rest of the site
- The Browse "More filters" fold now has the same chevron and filter icon as the other folds, and a small count when any of its filters are on, so you can see at a glance that something hidden is filtering the list.

## Round 157: swipe left for the next profile (phones)
- On a phone, a swipe to the left anywhere on a profile opens the next one. The page follows the finger a little, and the "Next profile" card says "or swipe left" on touch screens only.
- Swipes that start on the photo strip, chips, buttons or form fields, or that are mostly up and down, are ignored, so scrolling is not affected.

## Round 158: small polish
- On a profile, the box that checks the person against your preferences is now titled "Your preferences" (was "Against what you are looking for"); Hindi "आपकी पसंद".
- Filled purple dots and badges with white text now use the button colour, so they stay readable in dark mode (home FAQ "+" when open, the More filters count, step numbers).

## Round 159: Edit profile save bar only when something changed
- On Edit profile, the "Save profile" bar no longer sits over the page all the time. It stays at the end of the form as a quiet button until you change something; then it follows you down the page in purple with "You have changes that are not saved yet".
- Leaving the page with unsaved changes now asks first (the browser's own "leave page?" prompt).

## Round 160: choose the first WhatsApp message
- After a match, the WhatsApp button on the profile (and the "It's a match" banner) has three chips under it: Hello, Families, A call. The chat opens with that line typed in; the person still presses send in WhatsApp. English and Hindi.

## Round 161: phone menu closes like people expect
- Found live: the phone menu stayed open after tapping a link in it, and Escape or a tap outside did nothing. It now closes after moving to another page, on a tap outside, and on Escape (focus goes back to the menu button). It still opens without JavaScript.

## Round 162: desktop dashboard uses its right column
- On a wide screen, "Your profile" now sits in the right-hand column beside the people tabs, above the Account box, so the right side is no longer mostly empty and suggestions move up. Phones are unchanged (one column, same order).

## Round 163: Hindi screen-reader labels
- The logo link, the main menu and the page numbers on Browse now have their screen-reader labels in Hindi too (they were English only).

## Round 164: Sign-up checks the age as you pick it
- Step 1 of sign-up now shows the age as soon as the date of birth is picked ("Age: 27"), and says at once if it is under the legal age (21 for men, 18 for women) or the date doesn't exist, instead of after step 2. "Next" stays on step 1 until it is fixed.
- When "Myself" is chosen, the name label reads "Your full name"; for parents and others it keeps "Full name of the person getting married". Both in Hindi too.

## Round 165: Prompts save button matches the profile form
- "Save prompts" is now a quiet button until an answer or question changes, then turns solid with "You have changes that are not saved yet". Leaving the page with unsaved prompt answers asks first, like the profile details.
- Note on Round 164: the label change was checked live in both languages. The live age line itself was not tried in the browser, because entering a test date of birth was stopped by a safety check; the code passes type checks, lint, unit tests and the build.

## Round 166: Preferences save button matches too
- "Save preferences" is quiet until an age, religion, marital status or state changes (including the age shortcuts and "Any"), then turns solid with the unsaved line. Leaving with unsaved preferences asks first. All three edit forms now behave the same way.

## Round 167: Browse "Clear" only when there is something to clear
- The "Clear" link beside "Show N people" now only shows once a filter is set. Before, it sat there doing nothing on the default view.

## Round 168: → key opens the next profile
- On a computer, pressing → on a profile opens the next one (the phone already had swipe). It stays quiet while typing, inside the photo viewer, or with a modifier key held.
- The "Next profile" card says "or press →" on computers and "or swipe left" on phones, in English and Hindi.

## Round 169: one tap to start suggestions
- On My PremSetu, an empty "Suggested for you" now asks "What age are you looking for?" with five age chips (21–25 … 35–45). One tap saves that range and fills the suggestions; "More choices" opens the full preferences page.
- The duplicate "Set preferences" button above the empty box is gone (it shows only once preferences exist, as "My preferences"). English and Hindi.

## Round 170: "Next profile" for everyone
- Visitors and signed-in people who aren't members yet now get the "Next profile" card (with swipe on phones and → on computers) at the end of the short profile, instead of a dead end. It walks the same list they can browse.
- The next-profile card is one shared piece now, so both views look the same.

## Round 171: shorter locked cards on phones, no "Not now" after an interest
- Non-members see square cards on phones (was 4:5), so Browse shows more people per screen and less empty placeholder.
- Browse hides "Not now" on a person you already sent an interest to, got one from, or matched with.

## Round 172: Membership shows one card and one button
- When the checkout button is there, "Or pay by UPI yourself" (QR, UPI ID, UTR form) is now a fold, closed until tapped. The phone page is about half as long.
- With no checkout set up, or a UPI payment waiting or refused, the UPI steps stay open as before.

## Round 173: switch sample account in one tap
- The demo banner's "Try a sample account" used to bounce signed-in people back to My PremSetu. Now it opens "Switch sample account": the four sample people, one tap each, plus "Stay as {name}".

## Round 174: send interest straight from the shortlist
- Members see a "Send interest" button on each saved person they haven't contacted yet, so deciding from the shortlist takes one tap instead of opening each profile.
- The switch-account page no longer repeats its heading.

## Round 175: your own photo in the header and tab bar
- Signed in, the desktop "My PremSetu" button and the phone's Profile tab now show your own photo (initials or the icon when there is none), so the account reads as yours at a glance.
- Membership: the folded pay-by-UPI steps now match the "how paying works" fold below them in width and style.

## Round 176: a next step at the end of the browse list
- Visitors and non-members scroll past locked cards and used to hit the footer with nothing to do. The list now ends with one card: "Like someone here?", with Create free profile and Log in for visitors, or Become a member for signed-in non-members.

## Round 177: less to read at the top of browse, every religion in view
- Browse (visitors): removed the sentence above the filters. Each card already says photos are for members, and the card at the end of the list asks them to sign up, so the first profiles now start higher on a phone.
- Home quick search: the religion choices wrap onto a second line instead of sliding sideways with no sign that more exist, so every community shows at once.

## Round 178: answer an interest from the person's own page
- Someone who isn't a member yet and opens the profile of a person who sent them interest now sees "{name} is interested in you", their note, and Accept and Decline on that page. Before, the page showed only the locked profile, so they had to go back to their dashboard to answer.
- After an answer, that profile page refreshes too.

## Round 179: no empty circle while your photo loads
- The header pill shows your initial, and the phone Profile tab shows the person icon, underneath your photo. Before, both showed an empty circle for a few seconds while the photo loaded (seen on Arjun's account).

## Round 180: shorter empty states and match message
- Shortlist empty state: one line ("Tap the heart on any card…"). The page already says only you see the list, so the repeat is gone.
- Shorter text for: no suggestions left, no interest sent yet, profile waiting for checks, and the "It's a match" message. English and Hindi.

## Round 181: one sign for "save"
- The shortlist used a bookmark on the profile button, the dashboard link and the empty list, but a heart on cards and in the tab bar. It's a heart everywhere now; the profile button's heart fills in rose once saved.

## Round 182: a way forward on the shortlist for non-members
- Non-members could only look at their shortlist. One quiet line under the list now says members send interest and see photos from here, with a "Become a member" button (not a button on every card).

## Round 183: more to consider under a short shortlist
- With fewer than four people saved, the shortlist now shows up to four suggestions under the list ("More to consider"), skipping anyone already saved, so the page doesn't stop at one or two cards.

## Round 184: shortlist cards show the same facts as other lists
- For members, shortlist cards now carry height, education and "active this week", like browse and suggestions. They used to show only religion and job. Non-members see no more than before (the access rules decide).

## Round 185: say yes right from the card
- When someone has already sent you interest, their card on Browse and on your shortlist now has a "Say yes" button under "Waiting for you". One tap accepts and opens their profile with the number. Saying no stays on the profile, one step further, on purpose.

## Round 186: no grey boxes while photos load
- Photos come through an access check and can take a few seconds the first time. Cards, the profile photo and small avatars now show the person's own initials tone underneath while the photo loads, so a slow photo shows a calm placeholder instead of an empty grey box (light and dark mode).

## Round 187: initials under round photos

Round photos (your own on the dashboard and edit page, matches, interests, shortlist) now sit on top of the person's initials, so a slow photo shows letters, not an empty circle.

## Round 188: photos in "recently viewed"

The recently viewed chips on the dashboard show the person's photo when you may see it, and their initials otherwise.

## Round 189: send interest from the empty "sent" tab

When a member has sent no interest yet, the "sent" tab lists up to three people from their shortlist, each with a one-tap "Send interest" button.

## Round 190: signed-in visitors on How it works and Why PremSetu
- Members no longer see "Create free profile" there. Step 1 shows a tick and links to editing the profile; the steps open at "find"; the last box offers Browse and My PremSetu.

## Round 191: call a match from any card
- Cards for people you have matched with now carry a "Call or WhatsApp" button that opens their profile at the number.

## Round 192: "Spot the red flag" on Safety
- Five short situations, one at a time. Tap Okay or Red flag, see why in one line, get a score. Hindi and English.

## Round 193: Contact topic chips
- "What is it about?" chips (Payment, My profile, Report someone, Something else) open the email with the subject and the few lines we need already filled in. Owner details unchanged.

## Round 194: tap a question for your prompts
- Profile prompts: questions are tap chips instead of a dropdown, and a question used in another slot is left out.
- Only the first empty prompt starts open, so the edit page shows one thing to fill instead of two blank forms.
- A Remove button clears a slot (question and answer).

## Round 195: save and move on in one-at-a-time browsing
- In the one-at-a-time view, tapping the heart saves the person and slides to the next one, like a yes on a swipe app. The grid view is unchanged.

## Round 196: a clear "Not now" in one-at-a-time browsing
- In the one-at-a-time view, "Not now" is a full-width button under each person, so each card ends in a clear choice: heart to save, or Not now to skip. The grid keeps the small link.

## Round 197: no gap on the desktop dashboard, ideas on an empty shortlist
- /me on desktop: "Your profile" now spans two rows, so the interest list and suggestions sit together with no empty gap.
- /me/saved: with no preferences set yet, an empty shortlist still shows four of the newest profiles to heart.

## Round 198: age as taps on the home search
- Home quick search: the two 63-option age dropdowns became one row of tap chips (Any, 21–25, 25–30, 28–33, 30–35, 35–45).
- /browse turns the chip (age=21-25) into the usual from/to filters and cleans the address.

## Round 199: age ranges as one-tap links in the Browse filters
- The filter panel on /browse now opens with a row of age ranges (21–25 … 35–45). One tap applies it and keeps the other filters; the current range is highlighted. The dropdowns stay for exact ages.

## Round 200: answer buttons and one-tap widen
- Profile page: "Say yes" and "Decline" are now two equal buttons, with the heart, as on the dashboard.
- Dashboard: when fewer than 3 people fit your choices, a tile widens your age range by 3 years each side in one tap (other choices stay).
- Round 200b: the widen tile now picks the one choice that adds the most people (age by 3 years, any religion, anywhere, or any marital status) and says how many more. Unit tests for it.

## Round 201: biodata page
- New /me/biodata: your own profile as a one-page biodata, the way families pass them around. One button prints it or saves it as a PDF (only the sheet prints, black on white). Your phone number shows only if you switch it on.
- Dashboard: a "Biodata" button beside Edit and View.
- Round 201b: Hindi text no longer gets letter-spacing (it broke the joined top line of Devanagari, for example on small headings); the logo keeps its own.

## Round 202: biodata as a picture for WhatsApp
- /me/biodata: a new "Send as a picture" button makes a portrait PNG of the biodata (sized for WhatsApp) and opens the phone's share sheet; on a computer it downloads. Phone number only when switched on. Print stays as the second button.
- The picture is in English, because the image renderer cannot join Devanagari letters correctly. Fonts: Noto Sans (SIL Open Font License, copy in public/fonts); amounts say "Rs" because the font has no rupee sign.
- Round 202b: fixed the intro overlapping the first heading on the picture; amounts say "Rs" there.

## Round 203: send the shortlist to family
- /me/saved: one button sends a numbered list (first name, age, city and the profile link for each, up to 10) to family through the phone's share sheet, ending "Reply with the numbers you like." On a computer it copies the list and offers WhatsApp Web.

## Round 204: "More like this person"
- Profile pages (after Next profile) get a one-tap "More like {name}" link: same religion, age three years either side, same state when at least two others match. Hidden when nobody else matches, so it never opens an empty list.

## Round 205: details line up on wide screens
- On a profile page, the three detail folds sit side by side from tablet width up. There they now all open at once, so the columns line up and nothing hides behind a tap. Phones keep the first fold open and the rest on tap.

## Round 206: gentle festive redesign, part 1 (Dec 19)
- See web/DESIGN.md for the direction and the reference sites (Shaadi, Jeevansathi, WedMeGood).
- New palette: ivory paper, sandalwood, maroon kumkum for actions, marigold and mango-leaf green for decoration. No purple outside the logo. Dark mode retuned to warm browns.
- Drawn festive marks (components/festive.tsx): marigold toran, rangoli divider, diya. No image licences needed.
- Home: toran, two families joined by a bridge, one search bar in the hero, four icon promises, five icon steps, a sandalwood closing panel. The paragraphs, privacy table, membership blurb and FAQ left the home page.
- Footer: sandalwood with a toran instead of the dark band. Demo bar: soft rose.
- Login and sign-up side panel: sandalwood, toran, the two-families art.
- How it works and Why PremSetu: a toran header with one headline, icon steps with titles only, the closing panel matches the home page.
- Hidden photos show a soft head-and-shoulders instead of a bare letter.
- Photos: Pexels, Pixabay and Wikimedia are blocked from the build machine, so no stock photos were added.

## Round 207: festive part 2
- Browse: the filters fold into one bar at every width (the quick chips cover the common cases), so profiles show on the first screen on desktop too.
- My PremSetu: a toran and a diya beside "Namaste", the extra line under it removed.
- About, Safety, Contact and Membership: a toran at the top, lead paragraphs removed.

## Round 208: faces and arches
- Home: a row of illustrated faces under the promises (art, not members).
- Profile page: the main photo sits in an arch with a gold line, shorter on phones.

## Round 209: small taps
- Home: each of the five steps opens that step on How it works.
- Sign-up and login on phones: a toran at the top; the sign-up lead line removed.

## Round 210: last extra lines
- Home: tighter space between the search bar and the promises; a flower icon for "Every community".
- Empty boxes: the icon sits in a soft marigold ring like the home promises.
- About: the "Why we started" paragraph removed (the promise tiles say it). Dashboard: no line under "Live".

## Round 211: shorter lines (Dec 20)
- Image routes tried: Vercel AI Gateway refused the connection (401, nothing billed); Pexels, Pixabay and Wikimedia stay blocked on the build machine; Higgsfield has no credits. No photos added.
- Phones: the demo notice is one short line.
- Edit profile, preferences and biodata: the lead lines are shorter or gone.
- Hidden photos: the letter and the soft head-and-shoulders now line up at any card shape. The visitor profile photo is taller on phones and arched on wider screens.

## Round 213: accessibility pass (automated axe check, light, dark and Hindi)
- Every main page now passes axe (WCAG 2.1 AA plus best practices) for visitors and members, light and dark.
- Fixed: the demo notice is a labelled landmark; the privacy toggle text and selected button had low contrast in dark mode; a duplicate "Legal" landmark on Contact; an ARIA attribute on the biodata phone switch.

## Round 214: loading and tap feedback
- Loading screens: a small flickering diya and a soft sandalwood shimmer in the shapes of the real page (arched photos). Profiles now have their own loading screen, so a tap on a card answers at once.
- Cards and chips give a little on tap.

## Round 215: sign-up with pictures
- Sign-up step 1: "This profile is for" and "Looking for" are picture tiles (illustrated faces) instead of radio buttons, with a clear selected state and keyboard focus ring.

## Round 216: lighter cards
- Browse and suggestion cards: the facts line stays on one line on phones.

## Round 217: "Your steps together" (family feature)
- On a matched profile: five tappable steps two families usually take (first call, families talk, biodata swap, meet for tea, rishta) with a progress bar. Saved on that phone only; nothing is sent or shared.
- Speed check: pages load in well under a second locally; no large images; nothing to fix.

## Round 218: Activity (notifications)
- New Activity page (/me/activity), opened from a bell in the header (red dot when someone is waiting for your answer) and from the list on My PremSetu.
- A short timeline, grouped Today / This week / Earlier: interest you got (with Accept and Decline right there), interest you sent, yes and not-now answers, and matches (with a button to call or message).
- My PremSetu: Edit / View / Biodata buttons fit on small phones (they spilled off the right edge).

## Round 219: membership page
- The Free card is replaced by a Free or member table: five rows, a lock where members get more and a tick where both get it. Easier to scan than two lists.
- Added the true trust line "Paid once. Never renews" to the top.

## Round 220: biodata
- The biodata sheet now looks like one families pass around: a marigold toran across the top, a thin gold inner frame, section heads with a small marigold diamond, and the Hindi tagline at the foot.
- Phones: "Send as a picture" full width, the other two buttons side by side with their icons kept.
- Printing: old purple ink in the print styles changed to the maroon of the new palette; colours print as shown.

## Round 221: browse with no results
- When no one matches, the button now says "Clear filters and see 5" with a few faces of who is waiting, instead of "Clear all filters (5)", which read like five filters.

## Round 222: security, part 1
- Rate limits for sign-up, login (by network), password-reset requests, reports and UPI claims.
- Uploaded photos lose EXIF/GPS/XMP data before storage.
- More security headers. New SECURITY.md with what was tested and what is open.

## Round 223: security, part 2
- Tested every private page and route signed out, as a non-member and as a member (see SECURITY.md). No leaks found.
- Noted: add SESSION_SECRET in Vercel before real members.

## Round 224: registration fee and plans
- Registration ₹99 (one time) before a profile can go for review. My PremSetu shows "Pay ₹99 once to go live".
- Three plans on the membership page, swipeable on phones: Silver (3 months), Gold (6 months, shown first with a Featured mark, 40 interests a day), Setu Sathi (12 months, a helper from the team). Prices are placeholders the owner sets in Vercel: SILVER_PRICE_PAISE, GOLD_PRICE_PAISE, SETU_SATHI_PRICE_PAISE (now ₹499, ₹999, ₹2,499).
- Database: memberships table, plan end dates, registration gate, plan-aware interest limit; 3 new database tests. UPI payments carry which product they are for.
- Wording: "free profile" and "never expires" removed everywhere, including terms, refund policy and the member email.
- Phone header fits 360px screens again (the new bell pushed the menu off).

## Round 225: kundali and Guna Milan
- New page My PremSetu → Kundali: birth time (or "I don't know") and birth place from 79 Indian towns, then Moon sign, nakshatra and pada, lagna, Sun sign, Mangal dosha, a North Indian chart and where each planet is. Worked out in code (Schlyter orbital elements, Lahiri ayanamsa), tested against known positions.
- Registered members see their kundali; it is locked behind the ₹99 registration otherwise.
- Member profiles show Guna Milan with that person: score out of 36 in a ring, the eight checks as bars, Nadi and Bhakoot dosha, Mangal dosha from the Moon. Non-members see a locked card.

## Round 226: Jyotish Baba (AI, love and marriage only)
- One tap writes a love and marriage reading from the chart (saved, so it is written once). Six ready questions to tap, or type a short one.
- Topic lock before any AI call; daily limits by plan; refund on failure; strongest model by default (ASTRO_MODEL to change). Needs ANTHROPIC_API_KEY in Vercel; until then it says "coming soon".
- 5 new database tests, 2 new unit test files.

## Round 227: simpler to find
- My PremSetu opens with four big tiles: Kundali, Activity (red dot when someone waits), Saved, Plans.
- Home: a deep maroon block, "Kundali and Guna Milan, built in", with a drawn chart and a 28/36 ring, three short lines and one button.

- Tailwind `dark:` classes now follow the site's theme switch (Dark, and Auto on a dark phone). Before this, the kundali chart and the plan card tops stayed light in dark mode with unreadable text.
- Gold's Recommended badge uses a darker gold so its text passes contrast in both themes.
- Checked: axe clean in dark on /me, /me/kundali, /membership.

- Probed Jyotish Baba from outside the site (other origin, no origin, wrong type, signed out, GET): all refused.
- A smaller plan can't be bought while a bigger one is running; the page shows "You have {plan}" instead of a button, and the database keeps the bigger plan if an old order is paid later (DB test added).
- SECURITY.md updated.

- The 12 sample people are redrawn in a painted style: light from one side, soft shading on face, hair and clothes, open almond eyes with a catch-light, full lips and warmer smiles, a blurred background with soft lights.
- Still illustrations on purpose (the sample people are fictional). Photo-realistic pictures still need an image service: Vercel AI Gateway refused again today (401, nothing billed).
- Home, login and share-card copies refreshed.

- Guna Milan on a profile now shows the ring, one word (Good, Average or Low match), any dosha and one plain Mangal line ("both of you", "only you"...). The eight bars fold under "See all 8 gunas".
- On Your kundali, Mangal dosha is one word: Yes, No, or Mild (and from which). Hindi too.

- "₹499 once" lines (from before plans) now say "Plans from {Silver price}" and follow the price setting, on browse, profile and My PremSetu.
- Refund and Terms read the registration fee from the same setting as the payment page, so they can't drift. Terms says a smaller plan is not sold while a bigger one runs.

- New people's "Your next steps" gains "See your kundali" (add birth time and place), so the kundali is found right after sign-up. 5 steps now.
- The draft line on My PremSetu says "9 things left to fill before it can go live" instead of listing every field (the edit page lists them as chips).

- Baba now gets the 7th house (sign, its lord and where it sits, planets in it) and the full navamsa (D9) chart, worked out in code, not by the AI. Its instructions say to read marriage from these and name the placement in plain words.
- Navamsa maths unit-tested (50 unit tests pass).

- A visitor whose phone's first language is Hindi now sees the site in Hindi from the first page. Once they tap हिंदी or English, their choice wins, as before.
- Checked with curl: Hindi phone gets Hindi, English phone and no header get English, a saved English choice stays English.

- Your kundali shows the period running now (mahadasha and antardasha, and until when), worked out in code. Hindi too.
- Tiles lay out without a lonely tile on phones; on wide screens the four signs sit in one row.

- The security policy now gives every page visit a fresh random nonce. Only this site's scripts and scripts carrying that nonce run, so an injected script or onerror= handler is blocked (tested). 'unsafe-inline' for scripts is gone.
- Checked: sign-up and test payment flow, client navigation, 8 signed-in pages with no console errors.

- Members who added their birth details see each card's Guna Milan score ("25/36 gunas") on the photo, so they can compare at a glance without opening every profile.
- Only the number is shown; the other person's birth details never leave the server. Worked out in one database read for the whole page.

- Login limit per network address counts only wrong passwords, so people on a shared mobile network never block each other; sign-up and reset limits loosened for the same reason (new rate_peek, DB-tested).
- The browser journey test is brought up to date: 49 of 49 pass (was 17). It found and I fixed three small accessibility issues: the logo link's spoken name, the age chips and the contact cards now say what they show; one portrait colour pair raised to 5.3:1 contrast.
- Hidden profiles: checked they show "Page not found" with nothing of the person (status is 200 because pages stream).

- New page /guna-milan: two birth dates (and times, if known) in, the 36-guna score at once, with any dosha and the 8 parts in a fold. It works on the phone itself, so nothing is sent or saved, and it needs no account. Hindi too.
- Linked from the home kundali block ("Try Guna Milan free") and the footer; in the sitemap.
- Unit test: the calculator's Moon equals the kundali's Moon (51 unit tests pass); axe clean in light and dark.

- Member photos, the biodata picture and the data download send Cross-Origin-Resource-Policy: same-origin, a second lock on top of SameSite login cookies. Checked: photos still show on the site, no console errors.

- The home kundali block reads "Jyotish Baba, coming soon" while no AI key is set, so nobody expects a feature that isn't on yet. It changes by itself once ANTHROPIC_API_KEY is added.

- On phones the plans are no longer a sideways swipe (easy to miss): three big buttons (Silver, Gold, Setu Sathi with prices) show one plan at a time. Gold is shown first, or your own plan if you have one. Side by side on wider screens, as before.
- Works without JavaScript; older browsers simply show all three. axe clean in light and dark.

- Members with birth details now see each person's Guna Milan score on My PremSetu's suggestions and on the shortlist too (cards and the ideas under it), not only on Browse.

- Compare side by side (shortlist) now starts with a Guna Milan row ("29.5/36" next to "25/36") for members who added birth details.

- When birth details are saved, the biodata (page and shareable picture) gets a Kundali part with Moon sign (rashi) and nakshatra, as family biodatas usually have. Never the birth time or place.

- Visitors (and signed-in people without a profile) find Guna Milan in the header and phone menu.
- Admin: UPI payments waiting for a check, and the payments table, now say what each payment is for (Registration, Silver, Gold, Setu Sathi), so the team knows which plan to expect.

- Setu Sathi members see a "Your Setu Sathi" card on My PremSetu with Call and WhatsApp buttons to the PremSetu team (the business number on the Contact page), with a ready Namaste message. The helper itself is a person on the team.

- Under the sign-up form: "Need help filling this in? Call us" with the business number (tap to call) and its hours, for people new to forms on a phone. Hindi too.

- Reviewed every database query (all values are parameters, no SQL built from user input) and every server action (each checks the login or admin; public ones are rate-limited or token-based). Recorded in SECURITY.md.

- The Guna Milan ring (profile card and free calculator) fills from 0 to the score when it appears, and again when the calculator's dates change. Off for people who turn down motion in their phone settings.

- When both people have Mangal dosha, the Guna Milan card says it is usually seen as balanced, as families are told by their pandit, instead of leaving it as a worry.

- Every push to the site now runs types, lint, unit tests and the database access-rule tests on GitHub (first run passed). Noted in SECURITY.md.

- My PremSetu shows one line when a plan ends within 7 days ("Your Gold plan ends in 3 days (24 December)", or tomorrow, or today), and once it has ended, each with a Renew link that opens that plan on the payment page. Nothing is charged by itself. Hindi too.

- The plan-ending reminder on /me now works out the days in a helper, which fixes the lint error from round 254.
- Admin tiles now show members right now and money paid in the last 30 days.

- Passwords like Password1, India@123 or Krishna2001 are refused at sign-up, reset and change, with a plain message in English and Hindi. Unit-tested.

- A short tappable line under the home buttons: Register for ₹99 · plans from ₹499 (prices come from the plan settings). Browser test updated; 49/49 pass.

- The kundali page's coming-soon box now offers two taps: Find matches and Match two kundalis (free Guna Milan), so the page never ends in a dead end.

- The free Guna Milan page has a Show me an example button, so a first-time visitor sees a full result before typing anything.

- Contact check catches Hindi digits, broken-up and spelled-out numbers, and chat or web links, and now covers name, community, city, education and job title too. Unit-tested.

- State pickers (browse, edit profile, preferences) and the state chips show Hindi names in Hindi; the stored value stays the same.
- The contact page's complaint section (IT Rules and data protection) is now in Hindi too.

- The free Guna Milan result has Share with family (the phone's share sheet, or copy plus WhatsApp on a computer). It shares only the score and the page link, never the birth dates.

- Members with birth details can sort Browse by Guna Milan, best first (a quick chip and a sort option). Scores are worked out on the server for up to 300 matching profiles; profiles without birth details follow in the usual order. The list of profiles to show is decided on the server only.

- On Activity, interest you received shows the Guna Milan score next to Accept and Decline (members with birth details).

- A new member's next steps now include Register for ₹99 (paid once; then the profile can go live and accept interest), with a tap to see what it gives. Browser test 49/49.

- Security test found that /<tab>/evil.com slipped past the return-address check on the language switch and login. One strict check (lib/safe-path.ts) now guards every return address. Unit-tested and tried on the running site.

- Photo uploads read width and height from the file header and refuse anything over 10,000 px a side or 50 million pixels. Unit-tested; browser test 49/49.

- Four off-topic tricks slipped past the rule-based filter (maths, a Hindi essay, a 2000-word story, share tips). Now refused before any AI call; ordinary love and marriage questions still pass. Unit-tested.

- A unit test now checks every ready-made Jyotish Baba question passes the filter, in English and Hindi.

- The kundali page can make a clean kundali picture (North Indian chart, birth date, time and place, Rashi, Nakshatra, Lagna, Mangal dosha, running dasha) and hand it to WhatsApp, for family or a pandit. Own kundali only, after registration.

- The sample portrait with a headscarf gets shaded fabric that frames the face (no ears showing through, no seam), matching the painted style of the others.

- On phones that offer it (Android Chrome and similar), My PremSetu shows a small card: Add PremSetu to your phone, an icon on the home screen with no app store. One tap opens the phone's own prompt; closing it hides the card for good on that phone.

- If the AI slips in **bold**, # headings or - lists despite being asked for plain text, the page shows them as plain words and • bullets. Answers are still shown as text only, never as HTML. Unit-tested.

- Hindi pages are a step larger (Hindi letters read smaller than English at the same size).
- The phone header (logo, language, bell, menu) now fits down to 330 px wide in both languages; the logo keeps a fixed size.
- Checks: no console errors or hydration problems, injected scripts still blocked, accessibility clean, browser test 49/49.

- The safety quiz gets a sixth case: someone demanding money for a special puja over a dosha. The answer explains that Guna Milan is guidance, not a bill (English and Hindi).

- How it works (and the home steps) now say the ₹99 one-time fee in the Register step, from the plan settings.

- Download my data includes birth details, Baba question counts and saved readings.
- Privacy policy: kundali birth details, Jyotish Baba data, who sees what, Anthropic as the AI provider. Terms: plan interest limits, kundali for guidance only.

- The service delivery policy now describes what is actually sold: the one-time registration and the three plans, with Setu Sathi's phone help from the team.

- A visitor's view of a profile now lists Guna Milan with you among what members see.

- The sign-up and password checklists gain a fifth line, Not an easy one like Password1, which ticks only when the password would pass the server's easy-password check. Same list on both sides (lib/common-password.ts).

- When a parent, sibling, relative or friend runs the profile, My PremSetu says Namaste ji and Looking after Aditi's profile, instead of greeting them by the bride's or groom's name. Browser test 49/49.

- When family runs the profile, the kundali page asks When and where was Aditi born? and is titled Aditi's kundali.

- Looked through twelve pages in dark mode on a 360 px phone; all read well.
- The membership trust line is shorter so it stays on one line on small phones.

- When family runs the profile, the ready-made questions are about the bride or groom ("my daughter's marriage", "मेरी बेटी की शादी"; sister, brother, son, or her/his for relatives and friends), and the reading is titled with the person's name.
- The AI is told the reader is family and to write about the bride or groom (she/he, never "you"); only the relation is sent, never a name. Saved readings are kept apart for self and family.
- Every family question passes the topic filter (tested for all relations, both languages).

- Off-topic and trick questions refused with no AI call; an on-topic question reached the AI service (refused for the dummy key), showed the error, and the day's count was given back. Recorded in SECURITY.md.

- In Compare side by side, the highest Guna Milan score is marked in green (and read out as highest), unless everyone has the same.

- Setu Sathi is help the team gives by phone, so the admin page now lists the families with a running Setu Sathi plan: name, city, who runs the profile, matches so far, end date, and a Call button. Read through the database's admin check.

- Five new browser checks: the Guna Milan example, the kundali picture's access rule, Most gunas first ordering, the parent greeting and kundali wording, and the redirect tricks. 54/54 pass.

- The phone menu ends with Help: and the business number as a tap-to-call link, for anyone who gets stuck.

- The Jyotish Baba route refuses requests over 4 KB before reading them (413). Tested with a 1 MB body, broken JSON and extra fields like model and system (ignored).

- After paying the registration fee through the gateway, people land on the Registration done notice (it went to the member notice before, which they would not see).
- The payment webhook refuses bodies over 64 KB before reading them.

- The About box offers four sentence starters to tap (I live with…, At work I…, On weekends I like to…, I am looking for someone who…); when family runs the profile they read Our family is…, At work, they…, and so on. Hindi starters are gender-neutral. A tap counts as typing, so the unsaved-changes warning and the contact check still work.

- When family runs the profile, the edit page reads Edit Aditi's profile and the About section About Aditi.

- Under the kundali facts, a folded What do these mean? gives one plain line each for Moon sign, Nakshatra, Lagna, Mangal dosha and the current period (English and Hindi).

- Admin page has a tile with today's Jyotish Baba questions and how many people asked, so AI cost can be watched once the key is added. Counts only, no questions shown.

- The live "Show 12 people" counts on browse and preferences now have a generous limit per network or member (240 every 10 minutes), so a script cannot hammer the database through them.
- Bad filter input to the browse count no longer causes a server error; the button just keeps its last number.

- With Supabase, a sign-up for an email that already has an account now gets the same answer as a new one ("We sent a link"), no profile is made for the fake id Supabase returns (this used to fail), and the real owner gets a short English and Hindi email with links to log in or choose a new password.
- Demo mode keeps its plain message, since it sends no email.
- Unit test for the new email (59 pass). Sign-up and payment flow checked again.

- In Hindi, the state on profile cards, profile pages, the biodata and the shortlist compare now shows in Hindi (उत्तर प्रदेश), as the filters already did. City names stay as people typed them. The shared biodata picture stays in English.

- A "Listen" button (सुनें in Hindi) next to a profile's About text, under Jyotish Baba's reading and under each answer reads it aloud with the phone's own voice, for people who find long text hard to read. Nothing leaves the phone.
- Hindi text uses a Hindi voice; the button only shows when the phone has a voice for that language, so nobody hears Hindi read in an English voice. Tap again to stop.
- Checked in a browser with a stand-in voice: it reads sentence by sentence and turns back to Listen at the end.

- The visitor test looked for any phone link on a profile page and failed on PremSetu's own help line, added to the phone menu in round 288. It now allows that one number and still fails on any member's number or WhatsApp link. Browser tests: 54 of 54 pass.

- Safety tips get a "Listen to all" button (सब सुनें) that reads the six tips aloud.
- The kundali's "What do these mean?" box can be read aloud too.
- Same rule as before: shown only when the phone has a voice for that language. Accessibility checks clean.

- Every profile now has a short ID like PS10234, given by the database (a member can never pick or change it; a try to change it is ignored and does not send the profile back to review).
- The ID shows under the name on profile pages (visitors see it on the card too), on the biodata page and picture, and on the dashboard as "Your PremSetu ID", so families can say it on the phone or print it.
- Browse has a small "Have a PremSetu ID?" box: typing PS10234, ps 10234, 10234 or Hindi digits opens that profile, with the same rules as Browse (only live, unblocked profiles, or your own). Otherwise a short note says no profile was found.
- New migration 20261231000004_profile_ref.sql (Supabase needs it applied with the others). Unit tests 60 pass, database tests 71 pass, accessibility checks clean.

- Three database tests: every profile has its own ID starting at 10001; a member who tries to change their ID keeps the old one and the profile is not sent back to review; visitors can find a live profile by its ID through the public cards only.

- "Share with family" on a profile now sends "Have a look at Rohan's profile on PremSetu (PS10002):" with the link, so a parent can also find the profile by ID later.

- Admin search now takes a PremSetu ID (PS10234), and that profile comes first. The ID shows in search results and in the Setu Sathi families list, so when a family calls and reads out their ID, the team finds them at once.

- New browser check: a visitor reads the ID on a profile, types it on Browse in lower case with a space, lands on that profile; a bad ID goes back to Browse with a note. All 55 browser checks pass.

- When a member opens someone's photo (on the profile page or full screen), a faint repeated "PremSetu · PS10045" with their own ID lies across it, so a screenshot shared outside PremSetu shows whose screen it came from. Long-press save and drag are off on those photos.
- Drawn as a tiny SVG tile in the page (no extra request, allowed by the content security policy); text is escaped, unit-tested.
- Privacy policy and SECURITY.md explain it.

- Security: listing every owner-rights database function that anyone may call showed that is_matched, is_blocked, is_member, is_registered, is_admin, interest_limit and interests_sent_today would answer about any profile id. Through Supabase's public API a visitor could learn who matched or blocked whom, who pays and on which plan, and how many interests someone sent today.
- Fix (migration 20261231000005_private_helpers.sql): each helper now answers only about the caller, or a pair the caller is part of; the server and admins still get every answer, so all rules work as before.
- Database tests 77 pass (3 new), browser checks 55 pass, admin counts still right.

- "Active today / this week" could be read for any profile id, even someone who had blocked you or a profile not live yet. Now only for yourself, or a live profile with no block between you (migration 20261231000006_active_days_scope.sql).
- Fixed the round 302 test for PremSetu IDs: its change was rolled back before the check, so it could not fail. The try and the check now run together.
- Database tests 78 pass, browser checks 55 pass.

- Security: members could write files straight into their own folder of the Supabase photo bucket through the public API, skipping the server's checks (image type, 5 MB limit, size limits, GPS and camera data removed), then point their profile at that file.
- Fix (migration 20261231000007_photo_storage_server_only.sql): no member access to the photo bucket at all; the server uses its own key. A profile's main photo path must be a server-named file (main-<number>.jpg/png/webp) in its own folder; extra photos already had this rule.
- Database tests 79 pass (old storage test rewritten for the stricter rule), browser checks 55 pass.

- Security, serious: Supabase grants visitors and members full rights on new views. profile_cards is owned by the database owner, so updates through it skipped the profiles rules. With the public API key anyone could have changed the city, state, religion, profession or gender on any live profile. (The live site runs in demo mode on its own database, so nothing real was exposed.)
- Fix (migration 20261231000008_cards_read_only.sql): no insert, update or delete on the view for anyone; select only. The PremSetu ID counter is closed to callers (the trigger runs with owner rights; the column has no default).
- New database tests: writes through the cards refused for visitors and members; every view in public stays read-only; the ID counter refuses callers. Database tests 84 pass, browser checks 55 pass.

- Defense in depth: the app keeps phone numbers, emails and links out of "about" and interest notes, but a direct API call skipped it. The database now refuses 10+ digits in a row (separators and Hindi digits handled), email addresses and web or WhatsApp/Telegram links in those two fields (migration 20261231000009_no_contact_in_db.sql, new and changed rows).
- Database test covers four ways of writing a number or link, and that ordinary text with years and heights still saves. 85 pass.

- The database check against phone numbers, emails and links now covers prompt answers too (same migration, not yet applied anywhere). The old prompt-shape test accepts either refusal for its "extra phone key" case. Database tests 85 pass, browser checks 55 pass.

- Security and privacy: the privacy policy says nobody else sees your date of birth, but members could read every live profile's exact birth date through the API, because the members' rule returns whole rows.
- Fix (migration 20261231000010_dob_private.sql): the date_of_birth column is no longer readable by visitors or members. Ages come from age_of() (live profiles, yourself, the team); the exact date from dob_of() only for yourself and the team. Visitors have no read access to the profiles table at all (they only ever had the public cards).
- App queries switched to the helpers (profile pages, browse filters and age sort, admin search, kundali, data export). Checked: export includes your own date, kundali works, age sort orders 28, 29, 30, 31.
- Database tests 86 pass (one new, two updated for the stricter rule), browser checks 55 pass.

- Under "Send interest", a member with 5 or fewer left today now sees "You can send 3 more today." (आज आप 3 और भेज सकते हैं।), or that today's limit is reached, instead of finding out after tapping. Counts come from the same database rule that enforces the limit (20 a day, 40 on Gold and Setu Sathi).

- Until Jyotish Baba is switched on (ANTHROPIC_API_KEY in Vercel), the Baba line on the registration card and the three plans now ends with "(coming soon)" (जल्द आ रहा है), so nobody pays expecting it today. With the key added, the lines read as before, with no code change.

- robots.txt now also tells search engines to skip /id (the open-by-PremSetu-ID address), like profile pages, so no profile is reached through search.

- Under the home search, a small "Have a PremSetu ID?" link opens a box to type an ID (PS10234) and go straight to that profile, for families who got the ID by phone or on a printed biodata. Closed by default, so the home page stays as simple as before. Accessibility checks clean in light and dark.

- The printed biodata and the biodata picture now carry a QR code that opens the profile on PremSetu ("Scan to see this profile"), next to the PremSetu ID. A biodata passed hand to hand now leads back to the profile.
- Fixed: a full profile with the kundali and a prompt ran past the picture's 1350 px, cutting off the prompt and the footer. The picture now grows to fit (up to 1920 px); sparse profiles stay at 1350.

- When a page cannot load because the phone is offline, PremSetu now shows its own "You are offline" page in English and Hindi, with a Try again button that reloads the page, instead of the browser's error.
- A tiny service worker (public/sw.js) does only this: it saves the offline page once (signed out, so a shared phone never shows the last person's menu) and never serves an old copy of a real page. Registered on real deployments only, not on localhost.
- Tested by stopping the local server: the offline page appeared. Accessibility clean, browser checks 55 pass.

- New web/GO-LIVE.md: the steps to switch premsetu.ulki.in from the demo to real members, in order: Supabase (Mumbai region, every migration, make your own account the admin, keep Confirm email on), Resend, every Vercel setting with what to put in it (prices are placeholders; ANTHROPIC_API_KEY switches on Jyotish Baba; SESSION_SECRET), and what to do before the first real member.
- The old root DEPLOYMENT.md (MongoDB/Railway) now says it is for the old app and points to GO-LIVE.md.

- Browse has two more member filters that families ask for first: Manglik (not manglik / manglik) and "At least this tall" (5 ft 0 in to 5 ft 11 in). Each shows as a chip with an X, counts live on the Show button, and is offered back when a search finds no one ("Manglik or not (3)", "Any height (2)").
- A quick "Not manglik" chip joins the one-tap filters. Hindi labels included. Accessibility clean; tried with the sample data (5 people, 2 not manglik, 2 at least 5 ft 5 in).

- Partner preferences gain "Leave out manglik profiles" (मांगलिक प्रोफ़ाइल न दिखाएँ) and "At least this tall". Members' suggestions and the live "people fit" count follow them; the Browse "My preferences" chip carries them too.
- The one-tap actions (pick an age range, widen a choice) keep these two as saved instead of clearing them.
- New migration 20261231000011_prefs_manglik_height.sql. Checked in a browser: count went 5 to 2, the choice was kept after saving, and the Browse chip carried it. Database tests 86 pass, browser checks 55 pass, accessibility clean.

- On a profile, "Your preferences" now also ticks or crosses "Not manglik" and the height when the member set those preferences (for example "2 of 3 fit", with 5 ft 4 in crossed). The state there now shows in Hindi too.
- Unit test for the new fit parts (62 pass). Accessibility clean.

- On Activity, interest you sent that has had no answer for 7 days now says "No answer for a week. You can take it back and try others." with a Withdraw button, so it does not use up a slot in silence. Hindi included. Checked with the limit set to 0 (shown, button works), then set back to 7.

- The owner line on About ("PremSetu is run by … sole proprietor, trading as …"), the Email and Phone words, and the office hours on About and Contact now read in Hindi on Hindi pages. The owner's name, address, phone and email stay exactly as they were.

- Security and privacy: members could still read whether any live profile is a paying member, since when, and when they joined, straight from the profiles columns through the API (round 307 had only closed the helper function).
- Fix (migration 20261231000012_profile_meta_private.sql): those four columns are no longer readable by members; profile_meta() gives them to yourself, the server and the team. The site switched to it: dashboard "Member since", admin search "Member" badge and "Download my data" checked and still right.
- Database tests 87 pass (2 updated to read through the helper, 1 new), browser checks 55 pass. The matching "still open" item in SECURITY.md is closed.

- Sharing the free Guna Milan page on WhatsApp now shows its own picture: a 36-guna ring, "Guna Milan, free." and "Two dates of birth, one tap. Worked out on your phone.", with the PremSetu logo, instead of the general site picture. English only, because the picture renderer cannot shape Hindi letters correctly.

- Setu Sathi card on /me: "Ask us to call you". One tap; then it says "We will call you soon".
- Admin: "Setu Sathi families to call back" list with name, PremSetu ID, phone link and a "Called, mark done" button (logged). Team gets an email with the ID only.
- Database: new table, server-only writes, 3 a day, one open at a time; tests (db 90, unit 63, e2e 55).
- Admin and member dates now show India time.

- Visitors: rights only on the public cards view. No one can TRUNCATE (it skips row security), add triggers or foreign keys.
- Members can no longer write the admin list, audit log or payments directly (the server does).
- 4 older tests now expect the stricter "permission denied". DB tests 93/93, e2e 55/55.

- The full English and Hindi dictionary (about 170 KB of script, 46 KB compressed) was sent to every page because the language switch and a few small parts used it in the browser.
- Those parts now get only their few strings from the server (lib/i18n-keys.ts, lib/i18n-client.ts). The error page keeps its own five lines, checked against the dictionary by a unit test.
- Home, browse and membership now load about 490 KB of script instead of about 660 KB. Forms that need many strings (register, edit profile, preferences, kundali, Guna Milan) still load the dictionary on their own pages only.
- Unit 64, e2e 55, hydration check clean on 8 pages, Hindi check clean.

- Sign-up, login, forgot and reset password, and the free Guna Milan calculator now get only their own strings from the server instead of the whole two-language dictionary.
- Sign-up page script: about 680 KB down to about 510 KB; Guna Milan and login about 500 KB.
- Checked: sign-up and payment flow, Guna Milan result in English and Hindi, Hindi sweep clean, e2e 55.

- "Have a PremSetu ID?" on Browse is now a small link that opens the box, as on Home. It opens by itself when the last ID was wrong.
- e2e updated to open it first; axe clean; e2e 55.

- On Membership, the button on your own plan said "Add Gold", which reads like buying it again. It now says how much time it adds: "Add 6 more months" / "6 महीने और जोड़ें".

- Activity now shows "Viewed your profile": members see who (last 30 days, newest first, with photo and age); others see "N people viewed your profile this week" with a See who button.
- Account: "Let people see that I viewed their profile" switch. Off: your visits are not noted, past ones are removed, and you don't see who viewed you either.
- Silver plan lists it. Privacy page explains it. Data download includes the profiles you viewed, this setting and call-back requests.
- Database: server-only table and checked functions; blocks hide views both ways; team visits never noted; 90-day clean-up. DB tests 99, unit 64, e2e 55, axe clean light and dark.

- New e2e check: a non-member sees only the count, a member sees who by name, and the off switch removes the person from the list. e2e 56/56.

- With Larger text on, in Hindi, on a 360 px phone the header's menu button was pushed 15 px off screen on every page. The header buttons now lose a little padding in that case only.
- Home's row of faces now sizes by screen width, so the page never slides sideways at 320–360 px, larger text or not.
- Page-level guard against sideways sliding (overflow-x: clip); sticky header checked. e2e 56, hydration clean.

- When a member opens the profile of someone who looked at theirs, a small chip under the name says "Viewed your profile 2 days ago" (Hindi too). Same rules as the Activity list (members only, blocks and the off switch respected).
- axe clean light and dark, e2e 56.

- Privacy policy now lists the two new kinds of data: which profiles you opened (removed after 90 days, or at once if you turn it off) and Setu Sathi call-back requests.
- The database now removes views older than 90 days for everyone, not only for the profile just viewed, so the notice holds. Test added (DB round 334: 7 tests).

- New database test walks all 17 tables a signed-in person can read and checks, for a member and a non-member, that they see only their own rows (or what the rules share on purpose). It also fails if someone adds a readable table without adding it to the sweep. 33 checks pass; DB tests now 133.

- Families who don't open the site often now get one short email at 9 AM when interest has waited over a day: "2 families are waiting for your answer", in English and Hindi, with an Answer now button. At most once every 3 days; never names; off with the existing interest-email switch (its text now says so).
- Vercel Cron in vercel.json; the job runs only with CRON_SECRET (new line in GO-LIVE.md). Without it, nothing is sent.
- Tested: 401 with a wrong secret, 1 mail sent then 0 on the second run; unit 65, DB round 340 (5 tests).

- In "Viewed your profile" on Activity, each person you could send interest to (the gender you are looking for, no interest either way yet) has a Send interest button. It uses the same server action, limits and checks as everywhere else.
- axe clean light and dark, Hindi clean, e2e 56.

- Profile completeness now counts the four things given at sign-up (name, gender, date of birth, phone), so a new profile shows about 31% instead of 0%. Full profiles still show 100%. e2e 56.

- On the free Guna Milan page, signed-in people were told "ask Jyotish Baba" while Baba shows "coming soon" everywhere else. Until the AI key is added it now says "See your full kundali: signs, nakshatra and dasha."

- New "Call backs" count among the admin tiles; it lights up when a Setu Sathi family is waiting and jumps to the list. axe clean.

- New DB test: every link to a person deletes with them except payments (kept, detached, for tax law, as the privacy policy says). Deleting a full account leaves nothing pointing at it. Fails if a future table forgets.

- The Content-Security-Policy no longer allows inline <style> elements; only this site's style sheets or ones with the page's nonce. style="" attributes stay allowed (they can't run code). Closes CSS-injection tricks.
- Sign-up's no-script fallback moved into the stylesheet; checked with scripts off (both steps show).
- No violations on 24 pages or while clicking through menus, filters, lightbox, Guna Milan. e2e 56, unit 65.

- "Who will win the cricket match?", "Is a premium phone worth it?", "My patient has a fever" and similar no longer get through to the AI because a topic word hid inside them. News, sport, weather, politics, medicine, business, software and travel questions are refused before any AI call.
- Real questions in English, Hindi and Hinglish still pass (saas, patni, gunas, dosha, rashifal). Unit 67.

- Jyotish Baba and the birth details form now get only their own strings, so the kundali page no longer loads the full two-language dictionary (about 680 KB of script down to about 510 KB).
- Checked with a dummy AI key: ready-made questions show in English and Hindi, no raw keys; axe clean; e2e 56.

- Edit profile, photos, preferences, change password and delete account now get only their own strings; the label helpers moved to lib/i18n-labels.ts (no dictionary). No script chunk holds the two-language dictionary any more: every page loads about 490–510 KB of script instead of up to 680 KB.
- New unit test stops a client component from importing the dictionary again.
- Checked: no raw keys on 52 page views (visitor and member, English and Hindi, folds open); e2e 56; unit 69.

- New e2e check: 11 main pages in English and Hindi, folds open, must show no raw key like "ed.save". e2e 57/57.

- New "Community" box in Browse's More filters (members only, as the community is not on the public card): type part of it, e.g. "Agarwal" or "brah". Case doesn't matter; % and _ are taken literally. Chip, summary and the "Any community (n)" way out of an empty result work like the other filters.
- Visitors don't see it and it does nothing for them. e2e 58 (new check), axe clean.

- Preferences has a "Community" box (e.g. Agarwal). It narrows Suggested for you and the live "N people fit" count, travels with the "My preferences" chip on Browse, and shows in "how this profile fits" on a profile (members only, like the other extra preferences). The one-tap preference actions keep it as saved.
- New column partner_prefs.community (migration ...017). Unit 70, DB 140, e2e 58, axe clean.

- On the Hindi home page the small kundali drawing now uses the same Hindi marks as the real chart (लग्न, शु, चं, गु, सू, मं) instead of Asc, Ve, Mo.

- Profiles can now show what the father and mother do, and how many brothers and sisters, as on a printed biodata. One tap for the counts (0 to 5), short text for the parents' work.
- Shown in the Family group on the profile page and the biodata; included in Download my data.
- Database: new columns readable by signed-in people only, checked values, contact details refused, live profiles go back to review on change (migration 20261231000018).
- Tests: database 5 new (round354), browser check 59 pass.

- New test lists all 40 server actions: public ones need a reason, team ones must check for the team, and anything that costs or floods needs a rate limit.
- Photo uploads now limited to 30 a day per person; profile saves to 60 an hour. Messages in English and Hindi.
- Unit 74, browser checks 59 pass.

- The Guna Milan card on a profile now has one button: Ask Jyotish Baba about this match. Baba explains what matches well, what needs care, Mangal dosha, and gives gentle advice, in Hindi or English, with a Listen button.
- Until the AI key is set, the card says this is coming soon.
- Only the other person's Moon sign, nakshatra, Mangal dosha and the score go to the AI; privacy notice updated.
- Unit 75, browser checks 60 pass.

- New test lists all 11 route handlers with what guards them; a new route must be added with its reason.
- Rate limits on biodata and kundali pictures, the payment return check and Open a PremSetu ID.
- The Guna card button now reads Ask Baba about this match, on one line.
- Unit 77, browser checks 60 pass.

- New browser check: the session and language cookies are HttpOnly and SameSite, and page scripts cannot read them.
- Three sample profiles on the demo now have family details, so the Family part of a profile and biodata shows.
- Browser checks 61 pass.

- An edited live profile now arrives in the review queue with tags for what changed (for example About, Photo, Father's work), worked out by the database so it cannot be hidden.
- The queue also shows the family details for checking.
- The siblings row on profiles and biodata now reads Siblings.
- Database tests 149, browser checks 61 pass.

- History scanned for leaked keys: none. A new test stops keys or .env files being committed.
- .env.example now lists the four plan prices, the Baba key and model, and CRON_SECRET; the old single price setting, unused, is gone.
- Unit 80 pass.

- My PremSetu now suggests adding family details (parents' work, brothers and sisters) when none are filled in; one tap opens the right field in the editor. English and Hindi.

- New database test: exact lists of table rights, readable profile columns and functions open to visitors. A right granted by accident now fails the tests.

- New browser check: the Jyotish Baba API turns away other sites (403), scripts without browser markers (403), non-JSON bodies (415) and visitors (401), and says coming soon (503) without the AI key.
- Browser checks 62 pass.

- On the Hindi site, Send as a picture now draws the biodata on the phone itself, so Hindi words come out correctly joined (the server's picture maker could only do English). Same layout: photo, name, QR code, all fact groups, one prompt answer.
- English keeps the server picture.
- New browser check makes a real PNG from the Hindi page. Browser checks 63 pass; no CSP problems.

- Fixed a hole: send, take back and send again could repeat without limit, emailing the other person each time. Every send now counts towards the daily limit, and a repeat send to the same person within 7 days is not emailed again.
- Privacy page says the send record is kept for 7 days.
- Database tests 155, browser checks 63 pass.

- On the Hindi site, Send kundali as a picture is now drawn on the phone: the North Indian chart with Hindi planet names, birth date, time and city in Hindi, and the main facts (Rashi, Nakshatra, Lagna, Mangal dosha, running dasha) one per row.
- English keeps the server picture.
- Browser check now makes both Hindi pictures. Browser checks 63 pass.

- Deleting an account now asks for your password too (as well as typing DELETE). Wrong tries share the login lock.
- Unit 80, browser checks 63 pass.

- Under the kundali, one card: See whose gunas match yours best. Members go to Browse sorted by most gunas; others see the membership page.

- In the narrow side houses of the kundali chart, planets now stand one under another instead of crossing the lines; the same layout is used on the page and in the Hindi picture.
- Unit 80, browser checks 63 pass.

- The English kundali picture now places planets exactly as the page and the Hindi picture do, so nothing crosses the chart lines.

- New check: app code may not use raw HTML or eval/new Function (none today), so everything people type is always shown as plain text. Unit 81 pass.

- Account page, under Password: one button signs you out everywhere except the phone you are using, for a lost phone or a borrowed one. English and Hindi.
- Unit 81, database 155, browser checks 64 pass.

- Preferences now have one more tick: Vegetarian only (veg or vegan). It narrows Suggested for you and the live count, sets Browse's diet filter in one tap, and shows on each profile under Your preferences.
- Migration 20261231000021. Unit 82, database 155, browser checks 65 pass.

- Download my data now also has your plan and registration dates, the last reminder email, and the interests you sent in the last 7 days.
- New database test keeps the export complete as tables are added. Browser checks 65 pass.

- When your Guna Milan with someone is a good match (24 or more), the note with your interest offers one more tap-to-use opener: Our kundalis match well: 29.5 of 36 gunas. English and Hindi.
- Browser checks 65 pass.

- A short email in English and Hindi after a password change (with a link to choose a new one if it was not you) and after an account is deleted (with the contact page).
- Unit 83, browser checks 65 pass.

- Jyotish Baba now refuses, before any AI call, Hindi questions that slip in crypto, weather, cricket, politics or medicine, anything about hacking or passwords, and long encoded text.
- Ready-made and real Hindi/Hinglish questions still pass. Unit 84 pass.

- From the Guna Milan card: Full report to print or share. One page with both first names, Moon signs and nakshatras, the score out of 36, all 8 gunas with their meaning, doshas and Mangal dosha; print or save as PDF. Proper Hindi on the Hindi site.
- Same rules as the card (members only, live profile, both birth details); no birth dates, times or places on it.
- Browser checks 66 pass; no accessibility problems in light or dark.

- If Jyotish Baba has already explained this match, the printable report includes that reading too. Nothing new is asked of the AI on the report page.

- A profile page asked for the Guna Milan twice (card and note openers); it is now worked out once per request.
- SECURITY.md's tests table brought up to date: database 155, browser 66, unit 84, axe, CSP, key scan, action, route and rights checks.
- Browser checks 66 pass.

- No lint warnings left.
- GO-LIVE.md notes the call-back list in Admin and which emails need Resend.

- Family details (family type, parents' work, brothers and sisters) now have their own section in the editor, folded shut until opened, so a new profile's form is shorter. The section before it is now Religion and lifestyle.
- Browser checks 66 pass.

- A new profile's editor now opens just the first section that still needs something; the to-do chips at the top open the others. The new-user page is about a third shorter on a phone.
- Browser checks 66 pass.

*(The first run stopped here, after Round 383. The current handoff is the last section of this file.)*

# Second run (from Dec 22, 2026): original pictures and a full second pass

## Round 384: the pictures
- **Home**: one big picture behind the headline: two families meeting on a garlanded bridge over a lamp-lit river. Dawn on the light theme, moonlit evening on the dark one, and its own crop for phones (55 KB). The search card sits on the water.
- The four promises, the five steps and the closing panel are pictures too. New door garland (marigold and mango leaves) across every page top and the footer.
- **12 new sample portraits** in the same style, clearly illustrations of fictional people.
- Everything is drawn in code by `scripts/art/` (no image credits were available, and no real person's likeness is used). `node scripts/art/build.mjs` draws them all again.
- GitHub now runs the whole browser journey and photographs all 36 pages in 5 looks (phone, desktop, dark, Hindi) on every push, with an accessibility scan of each.
- Accept button on a card: its spoken name now starts with the word on the button.
- Browser checks 66 pass, unit 84 pass.

## Rounds 385 and 386: pictures on every page, one header
- Every public page, empty screen, message page and form now has its own small drawn picture (22 round ones so far), and the log in and register pages show the bridge beside the form.
- All "My PremSetu" pages share one header: a back link, the title, one line and a picture.
- Fixed: on the Guna report, a link labelled "My PremSetu" went to the other person's profile.
- "Your steps together" now sits under the person's photo and name, not above them.

## Round 387: link previews
- Sharing PremSetu on WhatsApp now shows the bridge at evening; Guna Milan shows a chart under a night sky; a shared profile sits in an arch under a marigold garland (still first name, age, place and work only, never the photo).
- The first two are fixed JPEG files of 60 to 80 KB (`scripts/art/share.mjs`): the PNG was over 800 KB, and WhatsApp skips heavy previews.
- A hidden or unknown profile's preview no longer says "Checked by the PremSetu team".

## Round 388: kundali, plans, browse
- The kundali panel on the home page and the "Jyotish Baba is coming soon" panel show the family astrologer under a wheel of 27 petals, one for each nakshatra.
- Plan cards have their own pictures (silver bangles, gold bangles, the Setu Sathi) and their buttons line up.
- My PremSetu on a computer: the account box sits right under "Your profile" instead of far below an empty space.
- Browse: less empty space at the top, facts on a card may take two lines, the photo note stays on one. The Guna report's garland no longer touches its heading.

## Round 389: the match moment and paying
- "It's a match!" opens on the bridge at evening with both faces over it, then the call and WhatsApp buttons.
- The payment pages show the plan's picture, its name and the exact amount, with "Paid once. Never renews by itself." The real gateway's page was English only; it now follows the reader's language, errors included.
- Deleting an account: the account goes first and the photo files last, and if the delete fails the person sees an error instead of "deleted".
- The picture run also covers eight moments behind a tap: the match, after paying, menus, open filters, a worked Guna Milan, the test payment.

## Round 390: one truth about checks, and a calmer Admin
- **Found on the second pass:** "Why PremSetu" promised an ID check, a live photo and a call with a parent, while the Terms said "we do not verify identity documents". Both now follow one switch, `idChecks` in `lib/business.ts` (on: the promises stay and the Terms and Privacy Policy describe them, with no copies kept; off: every page says only that a person reads each profile, photo and edit). **The owner must choose before the first real member** (GO-LIVE step 4), and a lawyer should read the new lines.
- The safety page promised action "within a day"; it now matches the Terms (normally one working day).
- **Admin:** what needs a person comes first (reports, then UPI payments, call backs, profiles to review); empty lists share one green line; the log reads as words, not code.
- Privacy policy: now names the fields added since it was written (parents' work, brothers and sisters, short answers, all preference choices), the look and text-size cookies, and what stays only on the person's own device.
- "Recently viewed" no longer asks for photos a non-member may not see. After paying, the notice shows the plan's picture.

## Round 391: the pictures families pass around
- The biodata and kundali pictures are redrawn as proper sheets: a garland across the top, a double gold edge, the photo in an arch, the site's heading font, a code that opens the profile. Same look in English and Hindi, because both are now drawn on the phone (`app/me/paper.ts`); the two server picture routes are gone.
- **Bugs found:** (1) WebP photos were left out of the English biodata picture; (2) once photos live in Supabase, the Hindi picture with a photo would have failed silently (a browser will not export a picture made from another site's image), so the owner's own photo now also comes as bytes from this site; (3) a photo link lives 60 seconds but the browser was told to remember the redirect for 5 minutes, which would have shown broken photos.
- If a picture cannot be made, the person is told.

## Round 392: the team's answer reaches the member
- **Found on the second pass:** "Send back to edit" put a profile back to draft with a note only the team could read. The member got no email and never learned what to change; an approved member was not told either.
- The team now ticks reasons (face not clear, other people in the photo, contact details in the words, and so on) and can add a short message. The member sees them on My PremSetu and on the edit page, each one tap from the place to fix it; "Send it again" appears once something was changed. Next time the team reads the profile, it sees what it had asked for.
- Emails: "Your profile is live", "Your changes are live" and "Your profile needs a small change" (never saying what was wrong, because inboxes are often shared).
- Migration 20261231000022 (`review_replies`, `admin_review()`), part of "Download my data" and the privacy policy. `tests/db/round392.test.mjs`. In the demo, log in as meera@premsetu.test to see it.
- Mother tongue: suggestions while typing, one spelling in the database ("हिंदी", "hindi" and "Hindi" now find each other), and shown in Hindi on Hindi pages.
- On the "It's a match!" page the number and WhatsApp are shown once, not twice.

## Round 393: emails that look like PremSetu
- All emails share one design: the garland, a small picture, a clear first line, one button, Hindi underneath. They still read well with pictures switched off. `lib/mail-text.ts`, pictures in `public/art/mail` (PNG, because some mail apps do not show WebP).
- The picture run now photographs every email.

## Round 394: Hindi that reads as Hindi
- On Hindi pages, cities, kinds of work and mother tongues now show in Hindi ("पुणे, महाराष्ट्र", "सॉफ़्टवेयर इंजीनियर"), on cards, profiles, biodata, activity and the shortlist. Anything not on our lists stays as the person wrote it. `lib/words.ts`, `lib/tongues.ts`.
- The edit form suggests cities, work and languages while typing, and stores one spelling ("मेरठ", "bangalore"), so "both in ..." and filters match more people.
- **Bug found:** Activity's "Today" followed the server's clock (UTC), so before 5:30 in the morning it showed yesterday's news as today's. It now follows the day in India.

## Round 395: two useful emails
- **New people, once a week:** a switch in Account (off until the member turns it on, with a small link under "Suggested for you"). A count of people who first went live since the last email and fit the preferences; never a name.
- **Your plan ends in a week:** once per plan period. Plans never renew by themselves, so until now a member found out only by opening the site.
- Both go out with the existing daily job (needs `CRON_SECRET` and Resend). Migration 20261231000023, `tests/db/round395.test.mjs`. Privacy policy and "Download my data" updated.
- **Bug found:** on a computer, the "Biodata" button on My PremSetu stuck out of its card. Fixed, and the picture run now flags anything that sticks out of a card.

## Round 396: signing up, checked line by line
- **Bug found:** a phone number typed as 098765 43210 or 91 98765 43210 (both common) was saved as typed, so the call and WhatsApp buttons a match sees would have failed. All the usual ways are now stored as one; a number that cannot be an Indian mobile is refused, other countries need their + and code.
- **Bug found (real mode only):** someone who signed up, did not find the email and signed up again would have got an error page. Now they get the link again.
- **Found for go-live:** Supabase's own mail service sends only a few emails an hour, so real sign-ups would have stalled. GO-LIVE step 2 now sets it to send through Resend, with ready PremSetu emails to paste in (`supabase/email-templates`, made by `node scripts/mail-templates.mjs`). Their links also work when the email is opened on another phone.
- "Check your email" is now a proper screen with a picture; an old or used link explains itself on the login page; after confirming, a new member lands on "finish your profile".

## Round 397: the team hears about it
- **Found on the second pass:** GO-LIVE said the team is emailed about new profiles, but no such email existed, and a safety report sent no email at all while the site promises a look within one working day. Both now email `ADMIN_EMAIL`: every report, and a profile to review when the list was empty before (so a busy day is not a full inbox).
- Reporting someone takes one tap: fake photo, asked for money, rude messages, wrong details, already married, something else; words are optional, and "Also block this person" is on the same form.
- **Bug found:** changing the main photo of a live profile said only "Photo saved", though it goes to the team first. It now says so.
- The browser run now also reports someone and checks the email, Admin and the log.

## Round 398: reporting someone never worked
- **The most important find of the second pass:** every report a member sent failed with an error page. The database rules were right and tested, but the site's own statement asked for a right members do not have. Fixed, with a test on that very statement and a browser check that reports someone, reads the team's email, and dismisses it in Admin.
- To be sure nothing else like it is hiding, a new test (`tests/unit/data.test.ts`) runs **every** database function of the site once, as the site calls it, on the demo database with all rules on, and every email query with the daily job. All others passed. A new function that is not in the test fails it.

## After Round 398: two small commits
- Tests for the kundali and Jyotish Baba database steps; emails use the site's own maroon.

# Third run (from Dec 23, 2026): the site as a first draft
The owner asked for the site to be treated as a first draft and picked apart. Every page was looked at again on a phone and a computer, as a visitor, a free member, a paying member and the team, with earlier choices open to question.

## Round 399: what is weak, worst first
1. **Visitors meet ten grey letters.** Browse, for anyone not signed in, is a wall of placeholder frames that each say "Photo for members". Nobody has a face, a voice or a reason to be remembered. A profile page is the same: a letter, two facts and a lock.
2. **The home page never shows the product.** Clip-art circles, clip-art arches, an astrologer. A visitor leaves without having seen what a profile looks like, what "interest" is or what happens after a yes. The headline does not even say this is a matrimony site.
3. **Too much is hidden behind taps.** How it works, Why PremSetu, Safety: one or two plain sentences each, folded into boxes with a plus sign. People have to work to read twenty words.
4. **Why PremSetu reads like an investor deck.** "THE PROBLEM", trust and choice ticks and crosses. Families do not talk like that.
5. **The member's home repeats itself.** Kundali, Activity and Saved are in the tiles, again in the Account list, and again in the tab bar. The people come after the admin.
6. **Cards with cut-off words.** "Bengaluru, Karna…", "my grandmother'…". Cards of different heights, holes at the bottom, "Not now" floating alone.
7. **A profile says the same thing three times.** Age, place, height, work and diet are chips at the top, then "The basics", then folded boxes. The folded boxes hide family and faith, which is what families came for.
8. **Every page wears the same clothes.** A garland at the top and one at the bottom of every page, the same evening picture closing three pages, a round picture beside every title, everything inside a white rounded box. When everything is festive, nothing is.
9. **The lettering could belong to any website.** The heading font is the one half of new websites use, and Hindi headings fall back to a plain text font, so the Hindi site looks unfinished next to the English one.
10. **Boxes inside boxes on forms,** and the button that matters ("Save profile", "Save preferences") is the pale one.
11. **Dates two ways:** registration asks day, month, year; Guna Milan shows "mm/dd/yyyy" to Indian families.
12. **Promises only the owner can keep:** ID checks, a call to the family, an office, village camps, home visits. Not changed here; listed for him.

## Round 400: one voice in two scripts
- Headings are now set in Rozha One, a poster face drawn in India, with English and Hindi as one family, like a printed wedding card. Hindi pages finally have real headlines. People's own words (about, prompts) have a book face of their own, Tiro, also in both scripts.
- The logo's lettering is a drawing now, so it never changes with the site's fonts. Link previews and the ₹ sign follow the new face.
- The garland hangs only where something is being celebrated: the front page, a match, a biodata, a Guna report. No round picture beside every title. The page ends in one dark band; signed in it is two short rows of links.

## Round 401: the front page shows the product
- **"This is how a rishta starts"**: an example profile you can play. Press Send interest, wait, she says yes, the number opens. It says it is an example, and nothing is sent.
- The page now says what it is ("Matrimony for every Indian family"). The four promises are one maroon ribbon instead of four clip-art circles. Jyotish Baba is offered only once he can answer.

## Round 402: visitors meet people
- For anyone who sees no photos, a person is a short row led by the name, city, faith and work, not an empty frame with a lock on it. One line at the top says what members see.
- A visitor's profile page leads with the name; what members see is a plain list. On a computer the filters are simply open.

## Round 403: nothing folded away
- How it works: the five steps with their pictures, read straight down. Why PremSetu: the four checks in the open, then who sees what; the "trust or choice" chart is gone. Safety: six tips you can read without tapping.
- Guna Milan asks for day, month and year like the sign-up form, not "mm/dd/yyyy".
- No paid plan lists "coming soon" any more.

## Round 404: members: people first, one menu
- My PremSetu: who is waiting, then suggestions, then your own profile, then one menu. Nothing appears twice.
- Cards: one line that always fits (city and height), their own words in full lines, actions on the bottom edge so a row lines up.
- A profile says each thing once: photo and name, their own words, what you share, Guna Milan, then every detail open in one table. Family and faith no longer hide behind a tap.

## Round 405: suggestions that think about both sides
- **Weakest part of the matchmaking:** "Suggested for you" was the six most recently active people who fit your wishes, the same six every day, and it never asked whether you fit theirs.
- Now the server weighs up to 120 people: do you fit what they are looking for, what do you share, is there a photo, are they around, have you opened them already. A small daily shuffle keeps the list fresh. The card says why ("Both vegetarian").
- What someone is looking for stays private: only the server reads it and it only changes the order. `lib/rank.ts`, migration 20261231000024, `tests/unit/rank.test.ts`, `tests/db/round405.test.mjs`.
- Every sample person on the demo now has their own words and family details.

## Round 407: small print, second look
- Small headings use the plain letters (the display letters are for big titles only). About is a short plain list; the edit page lost a box inside a box.

## Round 408: what it costs, said plainly
- **Membership** made you tap Silver to learn what "Everything in Silver" meant. Now: ₹99 once to join; what every plan gives, said once; then three cards that only show how they differ, all visible on a phone.
- The kundali page no longer ends in a big "coming soon" banner. Contact lost a second copy of the footer links. The footer's columns line up.
- The sign-up fee no longer lists a "love reading" that is not switched on.

## Round 409: a site that looks lived in
- Ten more sample people (Goa to Gangtok, Jain, Buddhist, Christian, Muslim, Hindu), each with their own words, family and picture, so Browse, the filters and the suggestions can be judged. Demo only (`supabase/demo-seed.sql`).
- Birth places: 39 more towns. Goa, Sikkim, the North East, Ladakh, Puducherry and the islands had none, on a site for every Indian family.

## Round 410: the front page shows, it does not explain twice
- Home told the same story twice: three steps beside the example profile, then five more in pictures. The five pictures stay on How it works; in their place is **a biodata "your mother will forward"**, shown as the real thing, with the reply every family group gets.
- How it works ends with the six questions families ask, answered in the open (they were written long ago and shown nowhere).
- The biodata and kundali pictures people send on WhatsApp had smeared fake-bold headings, and set people's own words in the title letters. Both fixed.
- Prices in sentences come from the settings, so changing a price changes every page. 97 unused texts in each language removed.

## Round 411: the only button on a card said "Not now"
- For members, every person in Browse had one button, and it was the "no". Now the card has **Send interest** (one tap, and it turns into "Interest sent"; it can still be taken back on the profile), and "Not now" is a small cross on the photo. The same button is on suggestions and the shortlist. The daily limit and the checks are the same as before.

# Fourth run (Dec 23, 2026, evening): upgrades
The live site could be opened and used from the cloud for the first time (sample account, sending interest, moving around): it works. The rounds below add what families do in real life and the site did not help with.

## Round 412: ask the family
- Before: the shortlist could be sent to family as a text message, and the answers got lost in a WhatsApp group.
- Now: one link. Family open it without an account, say who they are (Mummy, Papa, Didi or any name), and tap **Yes, Let's talk or No** for each person. The answers come back under each person on the shortlist, on their profile and in the comparison.
- Privacy: the page shows only what any visitor may see (first name, age, city, faith, work): no photo, no surname, no number. Only the member who sent it sees the answers. The link works 30 days, or until it is ended, which also clears the answers. Twelve family members per link; names are letters only.
- `lib/family.ts`, `app/f/[token]`, migration `20261231000025`, tests in `tests/unit/family.test.ts` and `tests/db/round412.test.mjs`, one new browser check. Privacy policy and "Download my data" updated. On the demo, Rohan has already asked his family.

## Round 413: what to talk about first
- After a match the site gave the number and stopped. Now it lists five or six things to ask early, picked from where the two profiles differ (city, faith, food, joint or nuclear, language), starting with something the other person wrote and always ending with the wedding question, which says plainly that dowry is against the law. `lib/talk.ts`; no AI, nothing stored.

## Round 414: small things found by using the live site
- Sending interest from a suggestion made the person vanish without a word. A note now says "Interest sent to Ritu", with a link to their page, where it can be taken back.
- Visitors saw all the men first, then all the women, always in the same order. The order is now mixed and new each day. "Next profile" for a visitor stays with brides or with grooms.

## Round 415: the three questions every family asks first
- Smoking, drinking, and whether the person would move city after marriage: no profile answered them, so families only found out on the phone. They are now a short "Habits and plans" part of the editor (one tap each, all optional), shown on the profile, in Compare side by side, and to the team when they check a profile.
- Members can filter Browse by "Does not smoke or drink". Only people who said no to both are shown; a blank is not an answer. The printed biodata leaves these out, since it is passed around freely. Visitors never see them.
- "What to talk about first" uses them: two people who would both rather stay in their own city get that question, and so do a couple where only one smokes or drinks.
- Migration `20261231000026`, `tests/db/round415.test.mjs`, two more unit tests, and the family details browser check now covers them.

## Round 416: tablets
- Nobody had looked at the site at tablet width since the redesign. Most pages were fine; on Membership the Setu Sathi price ran over its picture and the three cards started at different heights. Fixed.
- The picture run now has a sixth look, `tablet` (768 wide), and names any words that are wider than the box they sit in.

## Round 417: small Hindi and wording fixes from the pictures
- Family names follow the language ("मम्मी और दीदी के जवाब आ गए"), and read as "Mummy and Didi", not "Mummy, Didi". Sixteen more kinds of work read in Hindi.
- On a phone, "How you look in lists" on your own profile squeezed the visitors' card until the name broke in half. Found by the new width check; the two previews now sit one under the other.
- A browser check looked for Rohan on the first page of the visitors' list, whose order now changes daily; it looks at grooms only, which fit on one page.

## Round 418: the admin panel
- Before: one long page that could approve or send back profiles, answer reports, confirm UPI payments and tick off call backs. There was no list of members, no way to open one person, no record of the promised checks, and no way to note cash or a refund.
- Now four pages under Admin. **Today**: what waits, with the checks on each profile (Approve asks twice while one is missing), people worth a call, and the numbers. **People**: everyone, in lists (new, waiting, not finished, paid but not sent in, checks missing, no plan), search, and one record per person with contact, checks, team notes, payments and history. **Money**: each month's total and every payment. **Log**: every step the team took, which nobody can change.
- The team can record cash or a bank transfer (the plan switches on, the member gets an email) and a refund (only what that payment bought is taken back). It records refunds; it does not send money.
- The owner's decision on Dec 23, 2026: the ID checks, family calls, office, village camps and Setu Sathi stay on the site. The check ticks are how the team keeps the first two.
- Who gets in: only accounts in `admin_users`, and on Supabase only after the second sign-in step. The database now refuses a team password without that step, so a stolen password alone reads nothing. Every admin page and action asks first; `tests/unit/actions-guard.test.ts` fails if one does not. On the demo the team account is open to anyone, so it never shows the phone or email of someone who really signed up.
- The sample people had phone numbers that could belong to someone, and the demo now has Call and WhatsApp buttons next to them. They are now +91 00000 numbers, which cannot exist.
- An email bug found on the way: someone who had paid only the ₹99 registration was told their membership was on. They now get their own email.
- `lib/team.ts`, `lib/team-words.ts`, `components/team.tsx`, `app/admin/*`, migration `20261231000027`, `tests/db/round418.test.mjs`, `tests/unit/team.test.ts`, two new browser checks.

## Round 419: ready for the real database
- No page changed. The migrations, the settings and the way in for the team were checked against a database built like a new Supabase project, before one exists.
- Three faults fixed: missing table rights on new Supabase projects, a team password that opened profiles before the second step, and half-finished settings that could have opened the simple logins on real data. Details in `SECURITY.md`.
- `GO-LIVE.md` now has the right database address for Vercel (Transaction pooler), says which settings are secret and which are needed on day one, that `UPI_ID` is required until Cashfree, and that `mail.ulki.in` is already verified in Resend.
- Migration `20261231000028`, `lib/supabase-server.ts`, `lib/sign-in-level.ts`, `tests/db/round419.test.mjs`, `tests/unit/env.test.ts`.

# Fifth run (Dec 25, 2026): criticise first, then fix
The owner asked for the site to be criticised before anything is changed. Every page was looked at again (phone, computer, dark, Hindi) and the live demo was used as a visitor, as Rohan (member), Arjun (no plan) and the team, with the earlier lists set aside.

## Round 420: what is weak, worst first
1. **It says "every community" and then treats everyone as Hindu.** Rohan sees "17.5/36 gunas" on Sana Khan, Zoya Ansari and Grace D'Souza. A Muslim or Christian member is asked "Manglik?", gets "See your kundali" as a step to going live, "Not manglik" as a filter and "Your kundali" as the first line of the menu. Hurts: every family the headline promises to welcome. It reads as a site that did not think of them.
2. **One page gives two answers about Mangal dosha.** Sneha's Guna Milan says "both of you"; the table under it says "Not manglik". Rohan's own kundali calls his "mild", his biodata says "not manglik", and the match card says he has it. Hurts: parents, for whom this one line can end a rishta. Cause: the match card looks at the Moon only and never says that the other line is what the family wrote.
3. **The tick means nothing.** Every profile carries the same tick. Grace has 1 of 4 checks done and has it too. Tapping it does nothing, and no profile says what was checked, though "Why PremSetu" sells exactly that. Hurts: anyone deciding whether to trust a stranger, and the owner, who decided to keep the promise.
4. **Browse opens on ages 18 to 60.** A woman of 24 is shown men of 58, a man of 45 is shown girls of 18, even when they have already said "27 to 36". Hurts: women first. It looks careless at best.
5. **On a phone the first person is half a screen down.** Title, an ID link nobody needs, a big filter box, a row of chips, a count, and only then a face. For visitors a paragraph more.
6. **A profile does not open with what families ask.** Under the photo: age, city, job, ID number. Height, religion, community and education wait in a table five screens later, after the prompts, the gunas and the preferences.
7. **"Send interest" does not send interest.** On a profile the big button at the bottom of the phone jumps down to a second button with the same words.
8. **"100% complete", then four things to add.** Arjun is told both, one above the other. The number stops at the minimum the team needs.
9. **A new member sees no one until they answer a question.** "Suggested for you" is a compass and "What age are you looking for?". We know the person's age and whom they seek: show people first.
10. **Sign-up asks in the wrong order.** "This profile is for: a man / a woman", then "Looking for", then "Who is creating this profile?". A mother thinks "my daughter", which answers all three at once. On a phone the ₹99 is never mentioned before the account is made.
11. **A biodata no mother would send.** Every printed biodata has the date of birth; for kundali families the time and place too. Ours says "Age 32" and cannot be made to say more.
12. **Things on top of things.** The "not now" cross sits on the guna badge on every phone card. Petals fall across the headline. "With photo" is offered to visitors, who see no photos.
13. **Words from an office.** "Prompts", "Low match" in red about a real person, "Activity".
14. **Small untidiness.** Six suggestions in rows of four. Plain browser triangles on the kundali page. The signed-in footer on a phone repeats twelve links under a tab bar.

What is good and stays: the pictures and the lettering, the front page's example, the family link, the match page, the plain English and Hindi, the admin panel. The automatic checks (contrast, labels, sideways scroll) found nothing, so none of the above would ever have shown up there.

## Round 421: kundali only where a family uses it, and one answer on Mangal dosha (points 1 and 2)
- New rule in `lib/faith.ts`: gunas, manglik and birth charts are offered to Hindu and Jain families, and to anyone else only once they add birth details themselves. Used on My PremSetu (the "See your kundali" step and the menu), Browse (the manglik filter, "Most gunas first"), the profile form, preferences, the Guna Milan card and the locked list on a visitor's profile page. Account has a quiet "Want a kundali?" for everyone else.
- The home page asks "Does your family match kundalis?" instead of promising 36 gunas with every profile; the plan pages say the same.
- The Muslim, Christian, Sikh and Buddhist sample people no longer have birth details, so nobody on the demo sees "22/36 gunas" on them.
- Mangal dosha is one answer per person (no, mild, yes), the same on the card, the report and the kundali page. When the chart plainly disagrees with what the family wrote on the profile, both sides are told so in one line.
- The two folds on the kundali page use the site's own arrow.

## Round 422: the tick is earned, and a profile answers the first questions first (points 3, 6 and 7)
- The tick by a name is only for people whose ID, address, photo and family call the team has ticked in the admin panel. Before, every live profile had it. A new database function (`is_checked`, migration 29) decides; members and visitors still cannot read the team's list.
- Each profile says in one line what was checked and what is not yet, with a link to how we check. A half-checked profile says so plainly.
- Under the name: height and marital status, faith, community and language, studies, work. These were four screens down.
- On a phone, the button that follows you down a profile now sends the interest instead of only scrolling to another button. A small second button next to it leads to the note.

## Round 423: Browse starts with people who could fit, near the top of the screen (points 4, 5 and 9)
- Signed-in people start with ages around their own (or the range they saved), shown as a filter with an X that opens every age. Before, a 26-year-old woman started with men of 18 to 60. "Next" on a profile walks the same ages.
- My PremSetu suggests people from the first visit and asks "Which ages suit you?" above them, instead of showing nobody until an age was tapped.
- On a phone the title, the number of people and the view switch share one line, the filter bar is slimmer and "Have a PremSetu ID?" moved under the list.
- The "With photo" filter is only offered to members, who are the ones who see photos.

## Round 424: sign-up in the family's words, an honest percentage, clearer words (points 8, 10, 12, 13 and 14)
- Sign-up opens with "Who is this profile for?": myself, my son, my daughter, my brother, my sister, a relative, a friend. "My son" answers the next two questions by itself. It works without JavaScript too (the server fills it in). The page says at the top that filling in is free and ₹99 comes once, at the end.
- "100% complete" now needs the extra things the tips ask for, so it never stands next to a to-do list.
- "Prompts" is "In your own words". The low Guna Milan result is "Fewer than the usual 18" in plain ink, not a red "Low match".
- On phone cards the gunas badge no longer slides under the "Not now" button. The petals on the home page fall at the sides, not over the headline. Six suggestions sit in two rows of three.
- Signed in on a phone, the foot of the page has help, safety and the legal pages only.
- "Registration done" no longer tells someone who is already live to send the profile for review.

## Round 425: a biodata families can use (point 11)
- The biodata can carry the date of birth, and the birth time and place, each switched on by the owner for that copy. Off by default, and the page says who will be able to read them. The picture and the print follow the same switches.

## Round 426: a second look at the changed pages
- New pictures of every changed page in six looks (phone, computer, tablet, light, dark, Hindi) had no accessibility errors, no sideways scroll and nothing sticking out of its card.
- Fixed on the way: when both sides have only a mild Mangal dosha the card says so, instead of "both of you" next to "Not manglik". "Clear" on Browse shows only when it clears something.
- What is left is small: "Activity" is still an office word, and the full table on a profile repeats the first facts, as families expect from a biodata.

# Sixth run (from Dec 27, 2026): a long session that writes its own prompts
The owner asked for a long session that prompts itself. It runs in cycles: write a fresh prompt, use the site as that person, criticise worst first, fix from the top, test, look again. Each prompt stands here with its rounds.

## Cycle 1 prompt
> You are Sunita, 54, in Meerut. Your daughter sent you a link and you are making her profile on your phone while the dal is on the stove. You read Hindi easily and English slowly. You know her height in feet. You have never used a "form". Then be the daughter, 26, who opens what you made. Go from the first tap to the moment the profile is ready to send. Where do you stop, and why? Do not look at anything else until that hour is good.

## Round 427: what is weak, worst first
1. **After signing up you are dropped in front of seven folded drawers and three save buttons.** Nothing says what to do first, how long it takes or what it is for. This is the moment most people leave any matrimony site.
2. **Height is asked in centimetres.** No Indian family says 160.
3. **The town is asked, then the state of that town.** Religion hides in a list; studies and work must be typed.
4. **"About" is an empty box.** The hardest question of all, with no help.
5. **Anyone without a visible photo is a grey ghost with a letter on the chest.** That is every single person a visitor or a free member ever sees.
6. **Sign-up shows five questions at once,** also the ones the first answer settles.
7. **Nothing to look forward to.** After an hour of typing there is no "this is what families will read".
8. **"Complete your profile" on My PremSetu leads back to the drawers.**

## Round 428: the first profile, one question to a screen (points 1, 3, 4, 7 and 8)
- After sign-up a person lands on `/me/start`: eight short screens (height, faith and language, home, work, family, habits, a few lines, a photo). Next saves and moves on; every screen can be skipped; "Finish later" always works, and coming back opens the first thing still missing.
- The questions use the person's name when family fills it in ("What does Kavya do?"). Common answers are one tap: languages, studies, work.
- Naming a town fills in the state (`lib/city-state.ts`), here and in the editor.
- "Write a first draft from my answers" puts a plain, true paragraph in the box from what was already said. No AI, nothing invented; the family is told to make it their own.
- On a computer the biodata fills up next to the questions. The last screen shows the whole biodata, every line a link to its question, and says what happens next and what it costs.
- On a phone the tab bar steps aside and Next stays under the thumb. The editor stays for later changes, with a button to go one question at a time.

## Round 429: heights in feet and inches (point 2)
- A list from 4 ft to 7 ft with the centimetres behind each, in both forms. The database still keeps centimetres.

## Round 430: a person without a photo is a piece of cloth (point 5)
- Six Indian prints and weaves drawn for the site (tied dots, block-print flowers, lehariya, ikat, phulkari, jaali), in the six quiet colours we had, with the initials on a plain round. Picked by the person's ID, never by faith or place. A page of hidden photos now looks like different people.

## Round 431: sign-up asks one thing first (point 6)
- Only "Who is this profile for?" shows at first; the answer opens the rest, and man or woman opens "Looking for". It is plain CSS, so a tap before the page has finished loading counts, and without JavaScript everything shows.

## Cycle 2 prompt
> You are Rohan, 32, on the train home with one hand free, and on Sunday you are his mother with the same phone. Someone said yes two days ago. Six people are on the shortlist. Do what you came for: call the one who said yes, show the family, find one more person. Count the thumb-lengths before each of those. Then do it on a bad connection.

## Round 432: what is weak, worst first
1. **You are matched, and the number is at the very bottom.** On a phone the call and WhatsApp buttons came after the photo, the steps, the questions, the prompts, the gunas, the table and "next profile".
2. **The shortlist opens with two big boxes and no people.** "Ask the family" and "Compare" fill the first screen; the faces start under them.
3. **"Suggested for you" is cut in thin air.** The row stopped short of the edge of the screen, so it looked broken instead of "there is more".
4. **A tap on a slow connection does nothing for seconds.** No sign that it was felt, above all on the log-in page.
5. **The next person is two letters** on a page where members see photos.
6. **"Activity" is an office word.**
7. In Hindi a widow's profile says "widow / widower".

## Round 433: the next step first (points 1, 2, 3 and 5)
- Matched, on a phone: number, WhatsApp with a first message, and the safety line stand right under the photo. On a computer they stay beside it.
- The shortlist shows the people first; two small buttons lead to "Ask the family" and "Compare side by side" under them. While comparing, the table is on top.
- The suggestions run to both edges of the screen. "Next profile" shows the photo where the member may see it.

## Round 434: every tap answers (points 4, 6 and 7)
- A thin line runs along the top while the next page is on its way (only when it takes longer than a moment). The sample log-ins show a turning circle.
- "Activity" is "What's new" ("क्या नया है"). Widow and widower each have their own word in Hindi.
- From the pictures of rounds 428 to 431: the progress bar on the guided profile showed one long piece instead of eight, the last page's list was not a proper list for screen readers, and too many people shared the same cloth. All three fixed.

## Cycle 3, 4 and 5 prompts
> 3. You are the person who approves the printed wedding cards. Lay every page out in all six looks (phone, computer, tablet, light, dark, Hindi). Anything that would make you send the proof back: a cut row, a word under a button, two answers in one place, a stranger's grey circle.
> 4. You are on the Sangam Express between Meerut and Prayagraj, and the signal comes and goes. Type, tap and send on every form. What do you lose? Then read every sentence on the site aloud once.
> 5. You are the one person in the office on Monday at 10. Four profiles are waiting. How many screens do you open per profile?

## Round 435: small things that would send the proof back (cycle 3)
- In a list without photos the place ran under the heart ("Andhra Pradesh"). It wraps now.
- A person without a photo is the same piece of cloth in the interest you received as in the lists.
- "Log in" stands in the phone's header. It was two taps away, inside the menu, for people who come back every day.
- "Call or WhatsApp" on a card and in "What's new" opens the profile at the number, on a phone too.

## Round 436: nothing typed is lost without a signal (cycle 4)
- When the phone loses the internet a line at the top says so, and no form is sent into nothing. Before, it ended on "Something went wrong" and the typed words were gone. Press again when the signal is back.
- "You can send up to 20 a day" was wrong for Gold and Setu Sathi (40). It no longer names a number.
- The picture run now also measures the first visit on a slow phone (weight, first picture, jumps), in `shots/gallery/speed.json`.

## Round 437: the number next to the checks (cycle 5)
- "Spoke to the family" is one of the four checks, but the number was on another page. The review card now has Call and WhatsApp, and says who runs the profile.

## Round 438: Hindi all the way through, and more cloth
- Names of communities read in Hindi on a Hindi page and in a Hindi biodata ("हिंदू, कायस्थ", not "हिंदू, Kayastha"), typed in either language. What we do not know stays as the family wrote it. "हिंदी" has one spelling on the site.
- The round with the initials is smaller in lists, so more of the print shows. "Ask the family" and "Compare" share one line. The first-message choices stand together under their label.

## Cycle 6 prompt
> You are the elder sister, 34. You found your own husband on one of the big sites and now you do this for your brother. You know every trick of those sites. What do you reach for here that is not there?

## Round 439: find people by work, studies and income
- "More filters" starts with "Work or studies" (a doctor for a doctor, an MBA, a teacher) and "Earns at least". Any word of the work or the studies that starts like the one typed counts, so "CA" finds a CA and not a BCA, and "BTech" finds "B.Tech". In Hindi too ("डॉक्टर").
- For members only, like the other facts of the full profile: the server ignores the income filter for anyone else, so nobody can sort strangers by what they earn.
- Measured on a slow phone (4G at 1.6 Mbit/s, slow processor): every main page shows its first words in about one second, the front page's picture in 2.3, nothing jumps, and a first visit weighs about 370 KB. Nothing to fix there.

## Round 440: a last look with fresh eyes
- "Compare side by side" has the income too, which is the first line families put next to each other.
- Looked at again after that, the changed pages on the live demo and the rest in the pictures: what is left is small and by choice. The profile's full table repeats the first facts (a biodata does); "What you are looking for" has no line for work (Browse has the filter; saving it needs a database change, so it waits for the real database).

## Round 441: Hindi, read by a Hindi-speaking mother
**Prompt I wrote myself:** "Read only the Hindi pages. Where does the site still speak English, or a Hindi nobody would say about her daughter?"
- The profile editor and the guided first profile showed the city, work, mother tongue and community in English on a Hindi page. They now show "पुणे" and "शिक्षक"; saving turns them back into the one spelling in the database (a test checks every city and job goes there and back unchanged).
- Jobs: about 50 more names with Hindi (software developer, private job, soldier, physiotherapist, preparing for government exams…), and other ways families write them ("govt job", "CA", "housewife", "सरकारी नौकरी") land on one spelling, so the work filter finds them. A short word in the filter ("army", "business") stays as wide as typed.
- A woman who teaches is "शिक्षिका", a mother who sings "गायिका"; questions on a profile say "सकती" or "सकता", not both.
- Height is "फ़ुट" everywhere (the home page said "फ़ीट"). The first draft of "about you" handles the new jobs ("I work from home", "I am in the merchant navy").

## Round 442: the emails that bring a family back
- The match email says "You and Kavya both said yes" (subject too), one line about Kavya, and its button is "Call or message Kavya", which opens "What's new" with the call button on the first line. Before: "Kavya, 26, Jaipur and you both said yes" and "Open PremSetu".
- The interest email's button is "See and answer".
- Every email has its button again in Hindi under the Hindi half, cities are in Hindi there, and the "stop these emails" address is a real link in every mail app.
- The two Supabase templates were written again (`node scripts/mail-templates.mjs`).

# Seventh run (from Dec 27, 2026, morning): new angles
The sixth run ended when its own questions ran dry. This one starts from other ones: the big matrimony apps, a page that a person remembers, a doubter, the second week, and the hard cases.

## Cycle 1 prompt
> You have had two of the big matrimony apps on your phone for a year. You know what is wrong with them (their own reviews say it: sales calls, the same faces again and again, no answer and no word about it) and you know what they do well. Open PremSetu on day fifteen, not on day one. For every moment you have a habit for, say whether it is better here, the same, or missing. Do not list what is pretty.

## Round 443: what is weak, worst first
1. **A profile has a yes and a block, and no "no".** On every other site you say "not this one" where you have just read, and the next person comes. Here "Not now" is only on the cards in Browse, so whoever you ruled out after reading comes back tomorrow, also as "Next profile".
2. **Browse has no memory.** After an evening of reading twenty profiles nothing shows which ones. The number one complaint about the big sites ("the same profiles again and again"), and here it cannot even be seen.
3. **After a yes the magic stops.** Two families have found each other, and what they get is five grey circles and "0/5". On My PremSetu a match of two weeks looks like a match of two minutes. And the site is called *setu*, a bridge, yet the bridge is only wallpaper.
4. **There is no today.** "Suggested for you" is worked out anew each day and never says so. Who looked at your profile this week is hidden behind a bell.
5. **"What's new" leaves out the best news.** Mummy and Didi answered on the shared list, and that page does not know.
6. **"Declined."** The person who was turned down reads an office word and stands in a dead end; the person who tapped no by mistake can never undo it, though the database allows it.
7. **Silence.** An interest without an answer waits for ever on My PremSetu; only the other page says after a week that it can be taken back.
8. In Hindi a woman who teaches is "शिक्षक" on the cards (fixed on profiles in Round 441), and the team's sample account has the initials "Pट".

## Round 444: the bridge is built, not painted (point 3)
- After a match, "Your steps together" is a bridge between the two of you. Each finished step adds a span, from your side and theirs in turn, and the two pictures walk forward; with the fifth step they meet in the middle. The next usual step is named and ringed. Drawn in code from the site's own colours, so light and dark both follow; still when motion is reduced. `components/setu.tsx`.
- My PremSetu says for each match how far it is: "Next: Families talk".
- The example on the front page plays the same thing: "Send interest" builds your half, her yes builds the other, and the number opens where you meet.

## Round 445: a "no" on the profile (points 1 and 6)
- "Not now" stands next to "Send interest" on every profile, as a cross in the bar on a phone and as a line in the card on a computer. It sets the person aside on this phone (the same list as in Browse), goes to the next profile and offers Undo. "Next profile", the swipe and the arrow key skip anyone set aside.
- "Declined" is "Said not now", everywhere. Who was turned down reads "Only the two of you know" and gets a way on. Who said it themselves can send interest from their side after all.

## Round 446: Browse remembers (points 2 and 8)
- A small eye after the name marks everyone you have opened, and "Not opened yet" (a quick filter, once there is someone to leave out) shows only the rest. It uses the visits that are noted anyway; people who keep their visits private have no marks.
- Work reads right for women on Hindi cards too.

## Round 447: day fifteen (points 4, 5 and 7)
- My PremSetu shows who came by this week, with faces for members, in one line under the answers that wait.
- "Suggested for you" carries the day it was picked for.
- "What's new" has the family's answers: "Didi answered about your shortlist: Yes to Ritu, Yes to Sneha".
- An interest that has waited a week says so where it stands.

## Cycle 2 prompt
> Two people open this site for the first time tonight. One is 28, has seen every "trusted matrimony" page there is and gives it five seconds: what on this page could not stand on any other site? The other is a father who has been cheated before. He reads slowly, believes nothing, and looks for three things: are they real, who gets our number, what will it cost. Write down where each of them stops.

## Round 448: what is weak, worst first
1. **The maroon band is the most ordinary thing on the page.** "Checked by a person. Number stays private. Families meet first. Every community." Four slogans with four icons: any site could print them, and the father believes none of them, because a slogan is not an answer.
2. **The price of a profile is learned too late.** A visitor who opens a profile sees "Members see all of Aditi's profile" and "Create profile". He pays ₹99, comes back, and is told he needs a plan as well. That is exactly how he was cheated last time.
3. **Six padlocks in a column.** The profile a visitor opens says "no" six times and never why.
4. The line with prices under the search box says the same as the page further down, in the smallest letters on the page.
5. Good as they are: the bridge picture and the tagline, the example rishta, the biodata with Mummy's reply, who runs PremSetu, the contact page. Left alone.

## Round 449: the family group asks (points 1 and 4)
- The band is now the chat every family has about a site like this. Papa: "Are these real people?" Mummy: "Who all can see your photo?" Didi: "Will strangers start calling you?" Chacha ji: "And how much do they charge?" Each gets one straight answer, also what the tick means and what it does not. `components/family-asks.tsx`; the prices come from the same place as everywhere else, and the answer about checks follows `idChecks`.
- The small price line under the search is gone; its facts are Chacha ji's answer.

## Round 450: a locked profile that explains itself (points 2 and 3)
- "Hidden from strangers. Yours will be too." says why. Each thing a member sees has its own picture instead of a padlock.
- The whole cost stands there before the form: joining once, and the plan that opens full profiles.

## Cycle 3 prompt
> Everything so far was tried with nice names, on a good phone, on a good day. Now take the bad days. The other family corrects one line in their profile. Someone finds a match somewhere else. A link sent on WhatsApp in October is opened in December. The mother reads with large letters, his name has 23 letters, and he comes from Dadra and Nagar Haveli and Daman and Diu. What does the person see, and what do they think has happened?

## Round 451: what is weak, worst first
1. **A match can vanish without a word.** When the other family changes anything in a live profile it goes back to the team for reading, and until then it was gone from your matches, number and all, and its link said "Page not found". To the person it looks as if they were blocked, in the week two families started to talk.
2. **The best day has no place.** All five steps done, and nothing happens. Nobody says congratulations and nobody says what to do with a profile you no longer need, so strangers go on writing to someone who is engaged.
3. **Old links end in "404".** Families keep profile links in WhatsApp for months. A closed profile says "Page not found", as if the site were broken.
4. Large letters and very long names had never been looked at together. They are now two of the looks in the picture run (`large`, `long`).

## Round 452: a match stays a match (points 1 and 3)
- A match whose profile is being read again, or closed, stays in the list with the reason and the call button, and its page says the same instead of "not found". After a block, by either side, nothing is shown, as before. `awayPeople` in `lib/data.ts`.
- Any other closed profile: "This profile is not open any more. They may have found someone, or closed it for a while." with a way on.

## Round 453: Mubarak ho (point 2)
- With the fifth step the bridge closes and the page says so: "Mubarak ho, both of you!" It offers to close your own profile in one tap; the match still finds you, and everyone else sees the page above.

## Round 454: large letters and very long names (point 4)
The two hard looks found this on their first run, on a 360px phone:
- **For someone reading with large letters, people in Browse had no names.** "A…, 30", "S, 31", "H…, 32": the name was the part that gave way. This is the setting made for parents. A name now goes on to a second line and is never cut, and with large letters people come one below the other, with a big photo.
- The five step buttons ran into each other, "Call or WhatsApp" stuck out of its button, "Active today" went under the heart, and "Age: Any" was cut in the search on the home page. All have room now.
- A very long name ran off the screen in the greeting, on the profile, the biodata, the Guna Milan report and the family page. Such a name is set a size smaller (`nameProps`), and anything too long breaks instead of running out.
- Editing a live profile says beforehand that it leaves Browse until the team has read it, and that matches stay.

## Cycle 4: once more on the live site
> Forget what was built. Use the live demo as a member and then as a stranger, and write down only what a family would mention at dinner.

The bridge, the congratulations, Browse, the family chat and the closed-profile page were opened live, in Hindi, on a phone-sized screen, and hold up. What was left:
## Round 455: nobody just disappears
- The shortlist and "Interest you sent" had the same hole as the matches: someone who edits or closes a profile was simply gone. Both lists now end with "Not here for now: Priya. The profile is closed or being read again."
- "Call or WhatsApp" on a Hindi card broke over two lines; it says "अब बात करें". The Hindi prompt about food no longer needs "सकता/सकती".

A fresh look after this found only matters of taste, so the run ends here.

# Handoff (Dec 27, 2026): start here
Rounds 399 to 411 treated the site as a first draft; 412 to 417 added upgrades on top; 418 is the admin panel; 419 prepares the real database; 420 lists what was weak and 421 to 426 fix it; 427 to 442 are the sixth run (guided first profile, cloth instead of grey faces, a member's next step first, no words lost offline, a work and income filter); 443 to 455 are the seventh (the bridge after a match, "Not now" on profiles, Browse remembers, the family group asks, a match never vanishes, large letters and long names). Do more rounds only when the owner asks.

- **Last round:** 455. Nothing is half-done.
- **Tests:** build, types, unit (143), database (198), the browser journey (82 checks) and the picture run of about 660 page views (eight looks: tablet, large letters and very long names included; split over two jobs) run on every push; see the web checks on GitHub for the latest commit.
- **Live:** Vercel deploys every push to `rebuild/next-supabase`. The daily deploy limit is shared with BeyondWay; when a push says "Deployment rate limited", it has to wait, then any new push to that branch deploys, or in Vercel: Deployments, Create Deployment, that branch.
- **Never tried for real:** no real sign-up and no real family has used the site yet. The live demo was opened and used with the sample accounts on Dec 27; the guided first profile (`/me/start`) has only been walked through by the browser test, because it needs a new account. Supabase, Resend, Cashfree and Jyotish Baba have only run in demo or test form.

**Working on the PC**
- An old copy on the PC may hold changes from Dec 17 that were never pushed. Look at `git status` first and keep them on a branch of their own; do not overwrite them.
- `git fetch`, then check out `rebuild/next-supabase`. The app is in `web/`; read `web/CLAUDE.md` first (how to run it, the checks before a commit, the security rules). The `CLAUDE.md` in the top folder describes the old site.
- Push to `wip` to get the browser journey and the page pictures from GitHub Actions; Vercel ignores that branch. When green, push to `rebuild/next-supabase`, once per batch, because of the daily limit. Do not merge to `main`.

**Next focus, in order**
1. Go through the live site on a real phone in Hindi and English: sign up, edit a profile, browse, kundali, Guna Milan report, biodata, report someone.
2. Put the real services in, one at a time, following GO-LIVE.md, and try each for real.
3. An edit takes a live profile out of Browse until the team has read it. The site says so now, and matches stay, but a real improvement is to keep showing the last approved version meanwhile (needs a migration).
4. Ideas not started: work and income in "What you are looking for" (needs a migration); a line in "What's new" when a profile goes live; Baba voice questions; a Hindi link preview (the picture maker cannot shape Hindi).

**Only the owner can do**
1. Keep the promises. On Dec 23, 2026 the owner decided that the ID checks, family calls, office, village camps and Setu Sathi stay on the site (`idChecks` in `lib/business.ts` stays `true`). Do not ask again. Each must be real before the first family pays; the ticks in Admin show whether a profile had its checks, and since Round 422 families see the same on the profile.
2. Supabase project, with every migration up to `20261231000029`, and its mail sent through Resend with the two templates in `supabase/email-templates`.
3. Resend domain and key, Cashfree account, and the keys `SESSION_SECRET`, `CRON_SECRET`, `ANTHROPIC_API_KEY` (Baba).
4. Real prices (today's are placeholders) and a lawyer's review of the policies. Gold costs the same per month as Silver (about ₹167), so today only the extras sell it.
5. Setu Sathi (₹2,499) promises a person from the team who helps the family. Someone has to do that work, or the plan should come off the page.
