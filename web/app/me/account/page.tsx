import type { Metadata } from "next";
import Link from "next/link";
import { myBlocks } from "@/lib/data";
import { requireViewer } from "@/lib/session";
import { unblockAction } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { DeleteForm } from "./delete-form";

export const metadata: Metadata = { title: "Account and privacy", robots: { index: false } };

export default async function AccountPage() {
  const v = await requireViewer("/me/account");
  const blocks = await myBlocks(v.id);
  return (
    <div className="container-narrow py-10 grid gap-6">
      <div className="grid gap-2">
        <Link href="/me" className="text-sm">← My PremSetu</Link>
        <h1 className="text-3xl font-semibold">Account and privacy</h1>
      </div>

      <section className="card p-6 grid gap-3" aria-labelledby="who">
        <h2 id="who" className="font-semibold text-lg">Who sees what</h2>
        <dl className="facts">
          <dt>Anyone</dt><dd>Your first name, age, city, state, religion and work, once your profile is approved.</dd>
          <dt>Members</dt><dd>Your full profile and photo.</dd>
          <dt>Your matches</dt><dd>Your phone number, only if they are members and you both said yes.</dd>
          <dt>Never shown</dt><dd>Your email address, your date of birth, and your payments.</dd>
        </dl>
        <p className="text-muted text-sm">Signed in as {v.email}. To hide your profile without deleting it, use “Hide my profile” on <Link href="/me">My PremSetu</Link>.</p>
      </section>

      <section className="card p-6 grid gap-3" aria-labelledby="blocked">
        <h2 id="blocked" className="font-semibold text-lg">People you blocked</h2>
        {blocks.length === 0 ? (
          <p className="text-muted">Nobody. Use “Block” on a profile to stop someone seeing you, and to stop seeing them.</p>
        ) : (
          <ul className="divide-y divide-line">
            {blocks.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-2">
                <span>{b.name} <span className="text-sm text-muted">· since {new Date(b.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span></span>
                <form action={unblockAction}>
                  <input type="hidden" name="id" value={b.id} />
                  <SubmitButton className="btn btn-quiet" pending="…">Unblock</SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card p-6 grid gap-3 border-bad/30" aria-labelledby="del">
        <h2 id="del" className="font-semibold text-lg">Delete your account</h2>
        <p>This deletes your profile, photo, interests and matches straight away. It can&apos;t be undone. A record of any payment is kept, without your name, because the law requires it.</p>
        <DeleteForm />
      </section>
    </div>
  );
}
