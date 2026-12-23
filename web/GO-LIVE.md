# PremSetu: going live with real members

Today https://premsetu.ulki.in runs the **demo**: sample people, pretend payments, data cleared now and then.
These are the steps to switch it to real members, in order. Each step says what it needs from you.

## 1. Database and sign-in: Supabase
1. Create a Supabase project in the **Mumbai (ap-south-1)** region. (The free plan allows two projects; both are in use, so either pause one or use a paid plan.)
2. Apply every file in `web/supabase/migrations` in name order (Supabase dashboard, SQL editor; or `supabase db push`). Do not skip any: several close holes in Supabase's public API.
3. Do **not** run `seed.sql` or `demo-seed.sql`: they hold the sample people. Instead, sign up on the live site with your own email, then make that account the admin in the SQL editor:
   `insert into public.admin_users (user_id) select id from auth.users where email = 'your@email';`
4. In Supabase, Authentication → URL configuration: Site URL `https://premsetu.ulki.in`, and add `https://premsetu.ulki.in/auth/confirm` to Redirect URLs. Keep **Confirm email** on.
5. Copy the project URL, the anon key and the service role key for step 3.

## 2. Email: Resend
1. Add and verify the domain `ulki.in` (or a subdomain) in Resend.
2. Create an API key.
3. Let Supabase send through Resend too. Its own mail service is only for testing (a few emails an hour), so sign-ups would stop. Supabase → Authentication → Emails → SMTP settings: host `smtp.resend.com`, port `465`, user `resend`, password = the API key, sender e.g. `hello@ulki.in`, name `PremSetu`.
4. In Supabase → Authentication → Emails → Templates, paste `web/supabase/email-templates/confirm.html` into **Confirm sign up** (subject "Confirm your email for PremSetu") and `recovery.html` into **Reset password** (subject "Reset your PremSetu password"). They are in English and Hindi, and their links work even when the email is opened on another phone.

## 3. Settings in Vercel (Project → Settings → Environment Variables, Production)
| Name | What to put |
|---|---|
| `PREMSETU_MODE` | `supabase` |
| `DATABASE_URL` | the database connection string (Supabase → Project Settings → Database) |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | from step 1 |
| `SESSION_SECRET` | a long random text, 40 characters or more |
| `SITE_URL` | `https://premsetu.ulki.in` |
| `MAIL_PROVIDER`, `RESEND_API_KEY`, `MAIL_FROM` | `resend`, the key, e.g. `PremSetu <hello@ulki.in>` |
| `ADMIN_EMAIL` | where the team hears about: a profile waiting for review (when the list was empty), a report, a UPI payment to check, a call back |
| `CRON_SECRET` | any random text, 32+ characters (`openssl rand -hex 32`). Lets Vercel run the daily 9 AM emails (`vercel.json`): interest waiting, a plan that ends in a week, and the weekly new people email for members who switched it on; without it they stay off |
| `PAYMENT_PROVIDER` | `none` until Cashfree is approved (then `cashfree`); `mock` only for the demo |
| `UPI_ID`, `UPI_PAYEE` | your UPI ID, if you take direct UPI payments meanwhile (you confirm each one in Admin) |
| `REGISTRATION_PRICE_PAISE`, `SILVER_PRICE_PAISE`, `GOLD_PRICE_PAISE`, `SETU_SATHI_PRICE_PAISE` | prices in paise; today's are placeholders (₹99, ₹499, ₹999, ₹2,499) |
| `ANTHROPIC_API_KEY` | switches on Jyotish Baba (until then it says "coming soon") |
| `ASTRO_MODEL` | optional; leave empty for the default |
| `CASHFREE_ENV`, `CASHFREE_APP_ID`, `CASHFREE_SECRET_KEY` | after Cashfree KYC is approved |

Then remove `PREMSETU_DEMO` if it is set, and redeploy.

## 4. Before the first real member
- Sign in as the admin; set up two-step sign-in (Admin asks for it).
- Admin has four pages. **Today** is what waits for you, **People** is everyone with one record each, **Money** is the payments by month, **Log** is every step the team took.
- Before you approve a profile, tick the checks you really did (ID, address proof, live photo, call with the family). The site promises them.
- Cash or a bank transfer: open the person in People and use "Record cash or a bank transfer". For a refund, send the money yourself first, then press "Money sent back" on that payment.
- **Decide what "checked" means.** The "Why PremSetu" page promises an ID and address check, a live photo matched to the ID, a call with a parent and an optional home visit. The app has no step for these: people on the team must do them before pressing Approve. If you will, leave `idChecks: true` in `lib/business.ts`. If you won't yet, set it to `false`: the site, the Terms and the Privacy Policy then all say only that a person reads every profile and photo.
- Have a lawyer read `/privacy`, `/terms`, `/refund` and `/delivery`.
- Read `web/SECURITY.md` → "Still open".
- Run the checks locally: `npm test`, `npm run test:db`, and the browser test (see `web/CLAUDE.md`).

## 5. Good to know
- Vercel's free plan allows about 100 deployments a day, shared with BeyondWay. On Dec 21 it ran out at 12:15 PM IST, so pushes after that wait until it resets.
- Setu Sathi is a service people pay for: calls go to the business number, and Admin lists the families on it.
- Setu Sathi members can ask to be called back; the requests wait in Admin under "Call backs" until you mark them done.
- Emails (interest, match, daily reminder, password changed, account deleted) need step 2; until then nothing is sent.
