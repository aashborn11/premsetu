import { NextResponse } from "next/server";
import { z } from "zod";
import { getUser } from "@/lib/auth";
import { getViewer } from "@/lib/data";
import { getLang } from "@/lib/i18n";
import { myBirth, kundaliFor, matchWith } from "@/lib/astro/store";
import { checkQuestion } from "@/lib/astro/guard";
import { askerOf, babaReady, babaStream, giveBack, chartFacts, matchFacts, matchKey, readingKey, savedReading, saveReading, takeQuestion } from "@/lib/astro/baba";
import { getMyProfile } from "@/lib/data";
import { takeRate } from "@/lib/rate";
import { env } from "@/lib/env";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

const body = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("reading") }),
  z.object({ kind: z.literal("ask"), question: z.string().max(2000) }),
  z.object({ kind: z.literal("match"), other: z.string().uuid() }),
]);

const say = (status: number, code: string) => NextResponse.json({ error: code }, { status, headers: { "cache-control": "no-store" } });

/**
 * Jyotish Baba. Every check happens here, on the server, before any AI call:
 * same site, signed in, registered, birth details saved, on topic, not too fast, within today's limit.
 */
export async function POST(req: Request) {
  // Only this site's own pages may call it (a cookie alone is not enough).
  const origin = req.headers.get("origin");
  const allowed = new Set([req.headers.get("x-forwarded-host"), req.headers.get("host"), new URL(env().SITE_URL).host].filter(Boolean));
  let from = "";
  try { from = origin ? new URL(origin).host : ""; } catch { /* not a URL */ }
  // Browsers mark their own requests: Sec-Fetch-Site cannot be set by a page's script.
  const site = req.headers.get("sec-fetch-site");
  const same = from ? allowed.has(from) && (!site || site === "same-origin") : site === "same-origin";
  if (!same) return say(403, "origin");
  if ((req.headers.get("content-type") ?? "").split(";")[0] !== "application/json") return say(415, "type");

  const user = await getUser();
  if (!user) return say(401, "login");
  const v = await getViewer(user);
  if (!v.hasProfile || !v.isRegistered) return say(403, "register");
  if (!babaReady()) return say(503, "soon");

  let parsed: z.infer<typeof body>;
  // A question is at most 300 characters: refuse big bodies before reading them into memory.
  if (Number(req.headers.get("content-length") ?? 0) > 4096) return say(413, "long");
  try {
    const raw = await req.text();
    if (raw.length > 4096) return say(413, "long");
    parsed = body.parse(JSON.parse(raw));
  } catch { return say(400, "bad"); }

  const lang = (await getLang()) === "hi" ? "hi" : "en";
  const birth = await myBirth(v.id);
  const k = birth?.place ? kundaliFor(birth.dob, birth) : null;
  if (!birth || !k) return say(409, "birth");

  let ask: Parameters<typeof babaStream>[0];
  const asker = askerOf((await getMyProfile(v.id))?.managed_by, birth.gender);
  let key = readingKey(birth.dob, birth.time, birth.place, asker);
  let extra = "";
  if (parsed.kind === "match") {
    // The same rules as the Guna Milan card: members only, a live profile, both birth details saved.
    const r = await matchWith(v.id, parsed.other);
    if (r === "no_access") return say(403, "member");
    if (r === "mine_missing") return say(409, "birth");
    if (r === "theirs_missing") return say(409, "theirs");
    key = matchKey(key, parsed.other, r);
    extra = `\n${matchFacts(r)}`;
  }
  if (parsed.kind === "reading" || parsed.kind === "match") {
    const saved = await savedReading(v.id, key, lang);
    if (saved) return new NextResponse(saved, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
    ask = { kind: parsed.kind };
  } else {
    const q = checkQuestion(parsed.question);
    // Off-topic or empty: a fixed answer, no AI call, nothing counted.
    if (!q.ok) return say(422, q.why);
    ask = { kind: "ask", question: q.text };
  }
  if (!(await takeRate("astroBurst", v.id))) return say(429, "slow");
  if (!(await takeQuestion(v))) return say(429, "daily");

  const facts = chartFacts(k, birth.dob, birth.time, birth.gender) + extra;
  const enc = new TextEncoder();
  let all = "";
  const stream = new ReadableStream<Uint8Array>({
    async start(ctrl) {
      try {
        for await (const piece of babaStream(ask, facts, lang, asker)) {
          all += piece;
          ctrl.enqueue(enc.encode(piece));
        }
        if (ask.kind !== "ask" && all.length > 200) await saveReading(v.id, key, lang, all);
      } catch (e) {
        console.error("astro answer failed", e);
        if (!all) await giveBack(v.id);
        ctrl.enqueue(enc.encode(all ? "\n\n…" : "\u0000error"));
      } finally {
        ctrl.close();
      }
    },
  });
  return new NextResponse(stream, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" } });
}
