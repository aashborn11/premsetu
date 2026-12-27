import { cityText } from "@/lib/words";
import type { Metadata } from "next";
import Link from "next/link";
import { MeHead } from "@/components/me-head";
import { Bell, Check, HeartHandshake, Inbox, MessagesSquare, Send, Heart, CircleSlash, ChevronRight, Eye, UsersRound, X } from "lucide-react";
import { myActivity, myViewCount, myViewers, type ActivityRow } from "@/lib/data";
import { requireViewer } from "@/lib/session";
import { answerInterestAction, sendInterestAction, withdrawInterestAction } from "@/app/actions";
import { getLang, getT } from "@/lib/i18n";
import type { T } from "@/lib/i18n-dict";
import { ago, daysSince } from "@/lib/ago";
import { Avatar } from "@/components/avatar";
import { SubmitButton } from "@/components/submit-button";
import { ConfirmButton } from "@/components/confirm-button";
import { EmptyState } from "@/components/empty-state";
import { gunaScores } from "@/lib/astro/store";
import { familyNews, type FamilyNews } from "@/lib/family";
import { voterName } from "@/components/family-panel";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("ev.title"), robots: { index: false } };
}
export const dynamic = "force-dynamic";

type Kind = "got" | "sent" | "theyYes" | "youYes" | "theyNo" | "youNo";

/** What one interest row means for you right now, and when that last changed. */
function kindOf(r: ActivityRow): { kind: Kind; at: string } {
  if (r.status === "pending") return { kind: r.mine ? "sent" : "got", at: r.created_at };
  const at = r.responded_at ?? r.created_at;
  if (r.status === "accepted") return { kind: r.mine ? "theyYes" : "youYes", at };
  return { kind: r.mine ? "theyNo" : "youNo", at };
}

const LOOK: Record<Kind, { icon: typeof Bell; tone: string }> = {
  got: { icon: Inbox, tone: "bg-rose text-white" },
  sent: { icon: Send, tone: "bg-marigold-soft text-saffron-ink" },
  theyYes: { icon: HeartHandshake, tone: "bg-leaf-soft text-ok" },
  youYes: { icon: HeartHandshake, tone: "bg-leaf-soft text-ok" },
  theyNo: { icon: CircleSlash, tone: "bg-sunken text-muted" },
  youNo: { icon: CircleSlash, tone: "bg-sunken text-muted" },
};

function bucket(iso: string): "today" | "week" | "earlier" {
  const d = new Date(iso);
  const now = new Date();
  // The day in India: the server's own clock runs on UTC, where "today" starts at 5:30 in the morning here.
  const day = (x: Date) => x.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  if (day(d) === day(now)) return "today";
  return now.getTime() - d.getTime() < 7 * 864e5 ? "week" : "earlier";
}

function Item({ r, t, lang, guna }: { r: ActivityRow; t: T; lang: "en" | "hi"; guna?: number }) {
  const { kind, at } = kindOf(r);
  const { icon: Icon, tone } = LOOK[kind];
  const quiet = kind === "theyNo" || kind === "youNo";
  return (
    <li className={`relative grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 py-4 ${quiet ? "opacity-75" : ""}`}>
      <Link href={`/p/${r.other_id}`} className="relative rounded-full no-underline" tabIndex={-1} aria-hidden="true">
        <Avatar id={r.other_id} name={r.name} showPhoto={r.photo_shown} size={52} alt="" />
        <span className={`absolute -bottom-1 -right-1 grid place-items-center size-6 rounded-full ring-2 ring-surface ${tone}`}>
          <Icon size={13} strokeWidth={2.4} />
        </span>
      </Link>
      <div className="grid min-w-0 content-center">
        <Link href={`/p/${r.other_id}`} className="font-semibold text-ink no-underline hover:underline leading-snug">
          {t(`ev.${kind}`, { name: r.name })}
        </Link>
        <span className="text-sm text-muted">{[`${r.age}`, cityText(lang, r.city), ago(t, at), kind === "sent" ? t("ev.waiting") : null].filter(Boolean).join(" · ")}</span>
        {kind === "got" && guna !== undefined && (
          <span className="mt-1 w-fit rounded-full bg-marigold-soft px-2.5 py-0.5 text-xs font-bold text-saffron-ink">
            {t("sc.guna", { n: guna % 1 ? guna.toFixed(1) : guna })}
          </span>
        )}
      </div>
      {kind === "got" && (
        <div className="col-start-2 grid gap-2">
          {r.note && <blockquote className="quote">{r.note}</blockquote>}
          <form action={answerInterestAction} className="grid grid-cols-2 gap-2 max-w-sm">
            <input type="hidden" name="id" value={r.id} />
            <SubmitButton name="answer" value="accept" className="btn btn-primary btn-sm"><Heart size={15} aria-hidden="true" />{t("common.accept")}</SubmitButton>
            <ConfirmButton name="answer" value="decline" className="btn btn-secondary btn-sm" confirm={t("common.declineSure")} pending={t("common.sending")}>{t("common.decline")}</ConfirmButton>
          </form>
        </div>
      )}
      {kind === "sent" && daysSince(at) >= 7 && (
        <form action={withdrawInterestAction} className="col-start-2 flex flex-wrap items-center gap-x-3 gap-y-1">
          <input type="hidden" name="id" value={r.id} />
          <span className="text-sm text-muted">{t("ev.stale")}</span>
          <SubmitButton className="btn btn-secondary btn-sm" pending={t("p.withdrawing")}>{t("me.withdraw")}</SubmitButton>
        </form>
      )}
      {(kind === "theyYes" || kind === "youYes") && (
        <Link href={`/p/${r.other_id}#reach`} className="col-start-2 btn btn-secondary btn-sm justify-self-start">
          {t("ev.call")}<ChevronRight size={15} aria-hidden="true" />
        </Link>
      )}
    </li>
  );
}

const SAID = { yes: ["bg-ok-soft text-ok", Check, "fam.yesFor"], talk: ["bg-marigold-soft text-saffron-ink", MessagesSquare, "fam.talkFor"], no: ["bg-sunken text-muted", X, "fam.noFor"] } as const;

/** Someone in the family answered on the shared shortlist. */
function FamilyItem({ n, t }: { n: FamilyNews; t: T }) {
  return (
    <li className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 py-4">
      <span className="grid size-[52px] place-items-center rounded-full bg-marigold-soft text-saffron-ink" aria-hidden="true"><UsersRound size={24} /></span>
      <div className="grid min-w-0 content-center">
        <p className="font-semibold leading-snug">{t("ev.family", { name: voterName(t, n.voter) })}</p>
        <span className="text-sm text-muted">{ago(t, n.at)}</span>
      </div>
      <ul className="col-start-2 flex flex-wrap gap-1.5">
        {n.answers.map((a) => {
          const [tone, Icon, key] = SAID[a.answer];
          return <li key={a.id}><Link href={`/p/${a.id}`} className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold no-underline hover:underline ${tone}`}><Icon size={14} strokeWidth={2.6} aria-hidden="true" />{t(key, { name: a.name })}</Link></li>;
        })}
      </ul>
    </li>
  );
}

export default async function ActivityPage() {
  const v = await requireViewer();
  const [t, lang] = [await getT(), await getLang()];
  const [rows, news, viewers, viewCount] = v.hasProfile
    ? await Promise.all([myActivity(v.id), familyNews(v.id), v.isMember ? myViewers(v.id) : Promise.resolve([]), v.isMember ? Promise.resolve(0) : myViewCount(v.id)])
    : [[], [], [], 0];
  // Members with birth details see the Guna Milan score on interest they received, where they decide.
  const gunas = v.isMember
    ? await gunaScores(v.id, rows.filter((r) => kindOf(r).kind === "got").map((r) => r.other_id))
    : new Map<string, number>();
  const groups = (["today", "week", "earlier"] as const)
    // An interest waiting for your answer stays on top of its day; the rest by time, the family's answers among them.
    .map((b) => ({ b, items: [
      ...rows.filter((r) => bucket(kindOf(r).at) === b).map((r) => ({ at: kindOf(r).at, first: kindOf(r).kind === "got", node: <Item key={r.id} r={r} t={t} lang={lang} guna={gunas.get(r.other_id)} /> })),
      ...news.filter((n) => bucket(n.at) === b).map((n) => ({ at: n.at, first: false, node: <FamilyItem key={n.voter + n.at} n={n} t={t} /> })),
    ].sort((x, y) => Number(y.first) - Number(x.first) || Date.parse(y.at) - Date.parse(x.at)) }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="bg-glow min-h-[60vh]">
      <div className="container-page max-w-2xl pt-2 pb-10 grid gap-5">
        <MeHead back={t("common.back")} title={t("ev.title")} />
        {/* Who viewed my profile: members see who (last 30 days); others see how many this week. */}
        {viewers.length > 0 ? (
          <section className="card p-5 grid gap-3" aria-labelledby="views-h">
            <h2 id="views-h" className="font-sans tracking-normal font-bold text-base flex items-center gap-2">
              <Eye size={18} className="text-rose" aria-hidden="true" />{t("pvw.who")}
            </h2>
            <ul className="-mx-5 px-5 flex gap-3 overflow-x-auto no-scrollbar pb-1">
              {viewers.map((c) => (
                <li key={c.id} className="shrink-0 w-28">
                  <Link href={`/p/${c.id}`} className="grid justify-items-center gap-1 text-center no-underline text-ink">
                    <Avatar id={c.id} name={c.name} showPhoto={!!c.photo_shown} size={64} alt="" />
                    <span className="text-sm font-semibold leading-tight">{c.name}, {c.age}</span>
                    <span className="text-xs text-muted">{ago(t, c.viewed_at)}</span>
                  </Link>
                  {/* They looked; one tap says hello back. Only someone you could send interest to, and only once. */}
                  {!c.has_interest && v.seeking === c.gender && (
                    <form action={sendInterestAction} className="mt-1.5 grid">
                      <input type="hidden" name="to" value={c.id} />
                      <SubmitButton className="btn btn-primary btn-sm min-h-10 w-full px-1.5 gap-1 text-xs" pending="…" label={t("me.askName", { name: c.name })}>
                        <Send size={13} aria-hidden="true" />{t("pvw.send")}
                      </SubmitButton>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ) : viewCount > 0 ? (
          <section className="card p-4 flex flex-wrap items-center justify-between gap-3" aria-label={t("pvw.who")}>
            <p className="flex items-center gap-2 font-semibold">
              <Eye size={18} className="text-rose shrink-0" aria-hidden="true" />{viewCount === 1 ? t("pvw.count1") : t("pvw.count", { n: viewCount })}
            </p>
            <Link href="/membership" className="btn btn-secondary btn-sm min-h-11">{t("pvw.see")}</Link>
          </section>
        ) : null}
        {groups.length === 0 ? (
          <div className="card p-5">
            <EmptyState art="bell" title={t("ev.empty")}
              actions={<Link href="/browse" className="btn btn-primary">{t("nav.browse")}</Link>}>
              {t("ev.emptyBody")}
            </EmptyState>
          </div>
        ) : groups.map((g) => (
          <section key={g.b} aria-labelledby={`ev-${g.b}`} className="card px-5 py-2">
            <h2 id={`ev-${g.b}`} className="pt-3 text-xs font-bold uppercase tracking-[0.14em] text-muted font-sans">{t(`ev.${g.b}`)}</h2>
            <ul className="divide-y divide-line">
              {g.items.map((x) => x.node)}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
