import { blockAction } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { ReportForm } from "./report-form";

/** Report and block, for anyone signed in (member or not). */
export function ProfileSafety({ id, first }: { id: string; first: string }) {
  return (
    <div className="card px-5 py-2 grid gap-0 divide-y divide-line">
      <ReportForm id={id} />
      <details className="text-sm">
        <summary className="cursor-pointer text-muted py-2.5 min-h-11 hover:text-ink">Block {first}</summary>
        <form action={blockAction} className="grid gap-3 mt-3">
          <input type="hidden" name="id" value={id} />
          <p className="text-muted">
            You will no longer see each other anywhere on PremSetu, and any interest or match between you ends. You can
            unblock later from Account and privacy.
          </p>
          <SubmitButton className="btn btn-danger justify-self-start" pending="Blocking…">Block {first}</SubmitButton>
        </form>
      </details>
    </div>
  );
}
