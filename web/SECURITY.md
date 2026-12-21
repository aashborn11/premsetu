# PremSetu security report

Plain notes on how the site is protected, what was tested, and what is still open. Updated each round.

## How it is protected (already in place before Dec 21)
- **Database rules decide access** (Postgres row-level security). Visitors see only public cards of approved profiles; full profiles only for members; phone numbers only between matched people; photos only through `/api/photo/<id>`, which asks the database first.
- **Every server action** validates input with Zod and takes the user id from the session, never from the form.
- **Passwords**: scrypt hashes (local mode) or Supabase Auth. Login locked for one email after 5 wrong passwords in 15 minutes.
- **Sessions**: signed, httpOnly, SameSite=Lax, Secure cookies; changing the password signs out other browsers.
- **Headers**: Content-Security-Policy (no third-party scripts, no framing), HSTS, nosniff, strict referrer, camera/mic/location off.
- **Uploads**: 5 MB cap, file type checked by its bytes (JPG/PNG/WebP), stored only in the owner's folder.
- **Redirects**: `?next=` and the language switch only go to paths on this site.

## Tests run on Dec 21
| Check | Result |
|---|---|
| `npm audit` (production packages) | 0 known vulnerabilities |
| Database rule tests (62, real Postgres, each role) | all pass |
| Unit tests | all pass |
| Search for raw HTML injection (`dangerouslySetInnerHTML`) | none |

## Fixed on Dec 21
- **Round 222**
  - Rate limits by network address: sign-up (5 an hour), login attempts (30 per 15 minutes, stops trying many emails from one place), password-reset requests (5 per 15 minutes). By account: reports (10 a day), UPI payment claims (5 an hour). Stored as hashes only; tested.
  - Photo uploads lose hidden camera data (EXIF, GPS location, XMP, comments) before they are stored. A photo taken at home no longer carries the home's location. Tested for JPG, PNG and WebP.
  - Extra headers: X-Frame-Options DENY, Cross-Origin-Opener-Policy same-origin, upgrade-insecure-requests.
  - The database tests can now run on Linux as root (CI), so they were run here.

- **Round 223: access checks tested on the running site**
  - Signed out: My PremSetu pages send you to login; biodata picture, "download my data" and photos answer 401/404; admin redirects away.
  - Signed in as a non-member: admin redirects away; another person's photo answers 404; draft and pending profiles show "not found" with no name or details.
  - Payment webhook checks the gateway signature on the raw body with a constant-time compare.
  - The repository is public, so the demo's fallback login secret is public too. On the demo this changes nothing (anyone can already tap a sample account, including the sample admin), and real mode refuses to start without its own SESSION_SECRET.

- **Round 224: registration fee and plans**
  - Prices are decided on the server from the product name; the browser never sends an amount. A gateway result grants anything only when its signature checks out and the amount matches the order.
  - What a payment bought is recorded by the server and granted only inside the database (`complete_payment`). Members cannot write their own plan, end date or registration (tested). A repeated webhook grants nothing twice (tested).
  - A draft cannot be sent for review before the registration fee, even by calling the database directly (tested). Plans run out on their end date (tested); interest a day follows the plan (20 or 40), enforced by the database.

## Still open (needs the owner or a later round)
- **Before real members:** add a long random `SESSION_SECRET` in Vercel (Project, Settings, Environment Variables). I tried to add one, but my access to his Vercel settings was blocked, so it is his to add.
- The live site runs in **demo mode** (in-memory sample data, one-tap sample logins). Real members need the Supabase project and keys set in Vercel.
- `script-src 'unsafe-inline'` stays in the CSP because Next.js needs inline scripts; a nonce-based CSP is possible later.
- Sign-up says when an email already has an account (helps people, but tells others that email is registered).
