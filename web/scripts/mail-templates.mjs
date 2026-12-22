// Writes the two emails Supabase sends itself, to paste into its dashboard (see GO-LIVE.md, step 2).
//   node scripts/mail-templates.mjs
import { mkdir, writeFile } from "node:fs/promises";
import { SUPABASE_MAILS, supabaseMail } from "../lib/mail-text.ts";

const dir = new URL("../supabase/email-templates/", import.meta.url);
await mkdir(dir, { recursive: true });
for (const kind of SUPABASE_MAILS) {
  const m = supabaseMail(kind);
  await writeFile(new URL(`${kind}.html`, dir), m.html + "\n");
  console.log(`${kind}.html  subject: ${m.subject}`);
}
