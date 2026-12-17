import "server-only";
import { appendFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { env, writableDir } from "./env";
import type { Mail } from "./mail-text";

// Sending email. "outbox" (default, local): each email is appended to .local-outbox/mail.jsonl so
// tests and people can read it; nothing leaves the laptop. "resend": the Resend API, once there is
// a verified sending domain (needs RESEND_API_KEY and MAIL_FROM).

export const OUTBOX = join(writableDir(".local-outbox"), "mail.jsonl");

export async function sendMail(m: Mail): Promise<void> {
  const e = env();
  if (e.MAIL_PROVIDER === "resend") {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${e.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ from: e.MAIL_FROM, to: [m.to], subject: m.subject, text: m.text, html: m.html }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Resend refused the email (${res.status})`);
    return;
  }
  await mkdir(writableDir(".local-outbox"), { recursive: true });
  await appendFile(OUTBOX, JSON.stringify({ at: new Date().toISOString(), ...m }) + "\n");
}
