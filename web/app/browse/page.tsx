import type { Metadata } from "next";
import Link from "next/link";
import { browse, PAGE_SIZE } from "@/lib/data";
import { DIETS, MARITAL, RELIGIONS, STATES } from "@/lib/fields";
import { currentViewer } from "@/lib/session";
import { browseSchema } from "@/lib/validation";
import { ProfileCard } from "@/components/profile-card";

export const metadata: Metadata = { title: "Browse profiles" };
export const dynamic = "force-dynamic";

const AGES = Array.from({ length: 63 }, (_, i) => 18 + i);

export default async function BrowsePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const raw = await searchParams;
  const f = browseSchema.parse(raw);
  if (f.minAge > f.maxAge) [f.minAge, f.maxAge] = [f.maxAge, f.minAge];
  const viewer = await currentViewer();
  const { cards, total } = await browse(viewer, f);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const link = (page: number) => {
    const q = new URLSearchParams();
    for (const [k, val] of Object.entries({ ...raw, page: String(page) })) if (val) q.set(k, val);
    return `/browse?${q}`;
  };
  const more = !!(f.marital || f.diet || f.tongue || f.photo || f.sort === "age");
  const who = viewer?.seeking === "female" ? "brides" : viewer?.seeking === "male" ? "grooms" : "profiles";

  return (
    <div className="container-page py-10 grid gap-8">
      <div className="grid gap-2">
        <h1 className="text-3xl font-semibold">Browse {who}</h1>
        {!viewer && (
          <p className="text-muted">
            You are seeing first names and basic facts. <Link href="/register">Create a free profile</Link> to see who matches what you are looking for.
          </p>
        )}
        {viewer && !viewer.isMember && (
          <p className="notice notice-info">
            Members see full profiles and photos, and can send interest. <Link href="/membership" className="font-semibold">Become a member for ₹499</Link>
          </p>
        )}
      </div>

      <form method="get" className="card p-4 grid gap-4" aria-label="Filter profiles">
       <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto] items-end">
        <div className="field">
          <label htmlFor="minAge">Age from</label>
          <select id="minAge" name="minAge" className="input" defaultValue={f.minAge}>
            {AGES.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="maxAge">Age to</label>
          <select id="maxAge" name="maxAge" className="input" defaultValue={f.maxAge}>
            {AGES.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="religion">Religion</label>
          <select id="religion" name="religion" className="input" defaultValue={f.religion ?? ""}>
            <option value="">Any</option>
            {RELIGIONS.map((r) => <option key={r}>{r}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="state">State</label>
          <select id="state" name="state" className="input" defaultValue={f.state ?? ""}>
            <option value="">Anywhere</option>
            {STATES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-primary" type="submit">Show</button>
          <Link href="/browse" className="btn btn-quiet">Clear</Link>
        </div>
       </div>
        <details open={more} className="group">
          <summary className="cursor-pointer text-sm font-semibold text-rose-ink w-fit">More filters</summary>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 items-end mt-4">
            {viewer?.isMember ? (
              <>
                <div className="field">
                  <label htmlFor="marital">Marital status</label>
                  <select id="marital" name="marital" className="input" defaultValue={f.marital ?? ""}>
                    <option value="">Any</option>
                    {MARITAL.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="diet">Diet</label>
                  <select id="diet" name="diet" className="input" defaultValue={f.diet ?? ""}>
                    <option value="">Any</option>
                    {DIETS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="tongue">Mother tongue</label>
                  <input id="tongue" name="tongue" className="input" defaultValue={f.tongue ?? ""} placeholder="Any" maxLength={40} />
                </div>
              </>
            ) : (
              <p className="text-sm text-muted sm:col-span-2 lg:col-span-3">Members can also filter by marital status, diet and mother tongue.</p>
            )}
            <div className="field">
              <label htmlFor="sort">Order</label>
              <select id="sort" name="sort" className="input" defaultValue={f.sort}>
                <option value="new">Recently updated</option>
                <option value="age">Youngest first</option>
              </select>
            </div>
            <label className="flex gap-2 items-center h-11 font-medium">
              <input type="checkbox" name="photo" value="1" defaultChecked={!!f.photo} className="size-4" />
              With a photo
            </label>
          </div>
        </details>
      </form>

      <p className="text-muted" role="status">
        {total === 0 ? "No one matches these filters yet. Try a wider age range or another state." : `${total} ${total === 1 ? "person" : "people"}`}
      </p>

      {cards.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c) => <ProfileCard key={c.id} card={c} isMember={!!viewer?.isMember} />)}
        </ul>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-center gap-3">
          {f.page > 1 && <Link href={link(f.page - 1)} className="btn btn-secondary">Previous</Link>}
          <span className="text-muted">Page {f.page} of {pages}</span>
          {f.page < pages && <Link href={link(f.page + 1)} className="btn btn-secondary">Next</Link>}
        </nav>
      )}
    </div>
  );
}
