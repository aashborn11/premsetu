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
