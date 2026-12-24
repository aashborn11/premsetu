import "server-only";
import { z } from "zod";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Every server setting is read and checked here, once. Nothing else reads process.env.
const schema = z.object({
  PREMSETU_MODE: z.enum(["local", "supabase"]).default("local"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is not set (run npm run dev:local for local mode)"),
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET must be at least 32 characters"),
  SITE_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_SUPABASE_URL: z.string().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  // "none": no gateway; members pay by UPI directly (UPI_ID must be set).
  PAYMENT_PROVIDER: z.enum(["mock", "cashfree", "none"]).default("mock"),
  // Registration fee and plan prices, in paise. Registration ₹99 is the owner's figure; the three plan
  // prices are placeholders until the owner sets them here (Silver reuses the old membership price).
  REGISTRATION_PRICE_PAISE: z.coerce.number().int().positive().default(9900),
  SILVER_PRICE_PAISE: z.coerce.number().int().positive().default(49900),
  GOLD_PRICE_PAISE: z.coerce.number().int().positive().default(99900),
  SETU_SATHI_PRICE_PAISE: z.coerce.number().int().positive().default(249900),
  // The astrology guide (AI baba). Without a key the page shows "coming soon" and no request leaves the server.
  ANTHROPIC_API_KEY: z.string().optional(),
  ASTRO_MODEL: z.string().optional(),
  CASHFREE_ENV: z.enum(["sandbox", "production"]).default("sandbox"),
  CASHFREE_APP_ID: z.string().optional(),
  CASHFREE_SECRET_KEY: z.string().optional(),
  // Pay by UPI directly, checked by the team. Shown when UPI_ID is set (with or without a gateway).
  UPI_ID: z.string().regex(/^[\w.\-]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,63}$/, "UPI_ID must look like name@bank").optional(),
  UPI_PAYEE: z.string().max(60).default("PremSetu"),
  // Gets a short email when a member sends a UPI payment to check (optional).
  ADMIN_EMAIL: z.string().email().optional(),
  // Vercel Cron sends "Authorization: Bearer <CRON_SECRET>" to /api/cron/digest. Without it the job does nothing.
  CRON_SECRET: z.string().min(32, "CRON_SECRET must be at least 32 characters").optional(),
  // Email: "outbox" writes to .local-outbox/mail.jsonl; "resend" sends for real.
  MAIL_PROVIDER: z.enum(["outbox", "resend"]).default("outbox"),
  RESEND_API_KEY: z.string().optional(),
  MAIL_FROM: z.string().optional(),
  // 1 = public demo: shows a demo notice and one-tap sample logins. Pair with DATABASE_URL=pglite.
  PREMSETU_DEMO: z.enum(["0", "1"]).default("0"),
});

type Env = z.infer<typeof schema>;
let cached: Env | null = null;

const DEMO_SECRET = "demo-only-secret-not-for-real-members-0123456789";

/** On Vercel: the production address, else this deployment's address. Locally: SITE_URL or localhost. */
export function siteUrl(): string {
  if (process.env.SITE_URL) return process.env.SITE_URL;
  const host =
    process.env.VERCEL_ENV === "production" && process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? process.env.VERCEL_PROJECT_PRODUCTION_URL
      : process.env.VERCEL_URL;
  return host ? `https://${host}` : "http://localhost:3000";
}

/**
 * Zero-setup demo on Vercel: with no DATABASE_URL and not in Supabase mode, a Vercel
 * deployment runs the public demo (in-memory sample data, one-tap sample logins). It never
 * applies locally (there a missing DATABASE_URL is still an error) and never once a real
 * database is configured. The demo secret is public on purpose: it only signs sessions for
 * throwaway sample data that resets on every cold start.
 */
function withDefaults(src: NodeJS.ProcessEnv): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = { ...src, SITE_URL: siteUrl() };
  // Real members: never the demo's sample accounts or notices, even if the old setting is still there.
  if (src.PREMSETU_MODE === "supabase") out.PREMSETU_DEMO = "0";
  const vercelDemo = !!src.VERCEL && !src.DATABASE_URL && src.PREMSETU_MODE !== "supabase";
  if (vercelDemo) {
    out.DATABASE_URL = "pglite";
    out.PREMSETU_DEMO = src.PREMSETU_DEMO ?? "1";
    // Same as start:demo: a UPI ID no bank handles, so the UPI screens show and nobody can pay it by mistake.
    out.UPI_ID = src.UPI_ID ?? "premsetu.demo@notarealbank";
  }
  if (out.DATABASE_URL === "pglite" && out.PREMSETU_DEMO === "1" && !src.SESSION_SECRET) out.SESSION_SECRET = DEMO_SECRET;
  return out;
}

const onThisMachine = (url: string) => url === "pglite" || /@(localhost|127\.0\.0\.1)[:/]/.test(url);

export function env(): Env {
  return (cached ??= readEnv(process.env));
}

/** Checks the settings and refuses combinations that would open or break the site. */
export function readEnv(src: NodeJS.ProcessEnv): Env {
  const parsed = schema.safeParse(withDefaults(src));
  if (!parsed.success) {
    const msg = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Invalid server configuration: ${msg}`);
  }
  const e = parsed.data;
  // Local mode has its own simple logins: a shared sample password and no second step for the team. Never on a real database.
  if (e.PREMSETU_MODE === "local" && !onThisMachine(e.DATABASE_URL)) {
    throw new Error("DATABASE_URL is a real database, so PREMSETU_MODE must be supabase");
  }
  if (e.PREMSETU_MODE === "supabase" && e.DATABASE_URL === "pglite") {
    throw new Error("Supabase mode needs the real DATABASE_URL, not the demo's");
  }
  if (e.PREMSETU_DEMO === "1" && e.DATABASE_URL !== "pglite") {
    throw new Error("PREMSETU_DEMO=1 is only for the demo database (DATABASE_URL=pglite)");
  }
  if (e.PREMSETU_MODE === "supabase" && (!e.NEXT_PUBLIC_SUPABASE_URL || !e.NEXT_PUBLIC_SUPABASE_ANON_KEY || !e.SUPABASE_SERVICE_ROLE_KEY)) {
    throw new Error("Supabase mode needs NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY");
  }
  if (e.PAYMENT_PROVIDER === "cashfree" && (!e.CASHFREE_APP_ID || !e.CASHFREE_SECRET_KEY)) {
    throw new Error("PAYMENT_PROVIDER=cashfree needs CASHFREE_APP_ID and CASHFREE_SECRET_KEY");
  }
  if (e.PAYMENT_PROVIDER === "none" && !e.UPI_ID) {
    throw new Error("PAYMENT_PROVIDER=none needs UPI_ID, or members would have no way to pay");
  }
  if (e.MAIL_PROVIDER === "resend" && (!e.RESEND_API_KEY || !e.MAIL_FROM)) {
    throw new Error("MAIL_PROVIDER=resend needs RESEND_API_KEY and MAIL_FROM (e.g. PremSetu <hello@your-domain>)");
  }
  if (src.NODE_ENV === "production" && e.PAYMENT_PROVIDER === "mock" && e.PREMSETU_MODE === "supabase") {
    throw new Error("The mock payment provider cannot run in production");
  }
  return e;
}

/** A folder the server may write to: the project folder locally, the temp folder on Vercel (read-only disk). */
export function writableDir(name: string): string {
  return join(process.env.VERCEL ? tmpdir() : process.cwd(), name);
}

/** True on the public demo site. */
export function isDemo(): boolean {
  return env().PREMSETU_DEMO === "1";
}
