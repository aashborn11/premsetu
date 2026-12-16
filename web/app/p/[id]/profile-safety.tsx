import { blockAction } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { getLang, getT } from "@/lib/i18n";
import { ReportForm } from "./report-form";

/** Report and block, for anyone signed in (member or not). */
export async function ProfileSafety({ id, first }: { id: string; first: string }) {
  const [t, lang] = [await getT(), await getLang()];
  return (
    <div className="card px-5 py-2 grid gap-0 divide-y divide-line">
      <ReportForm id={id} lang={lang} />
      <details className="text-sm">
        <summary className="cursor-pointer text-muted py-2.5 min-h-11 hover:text-ink">{t("p.block", { name: first })}</summary>
        <form action={blockAction} className="grid gap-3 mt-3">
          <input type="hidden" name="id" value={id} />
          <p className="text-muted">{t("p.blockBody")}</p>
          <SubmitButton className="btn btn-danger justify-self-start" pending={t("p.blocking")}>{t("p.block", { name: first })}</SubmitButton>
        </form>
      </details>
    </div>
  );
}
