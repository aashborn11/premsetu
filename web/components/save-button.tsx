import { Bookmark, BookmarkCheck } from "lucide-react";
import { toggleSavedAction } from "@/app/actions";
import { getT } from "@/lib/i18n";
import { SubmitButton } from "./submit-button";

/** Shortlist toggle. A plain form, so it works before JavaScript loads. */
export async function SaveButton({ id, saved, className = "btn btn-secondary" }: { id: string; saved: boolean; className?: string }) {
  const t = await getT();
  return (
    <form action={toggleSavedAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="save" value={saved ? "0" : "1"} />
      <SubmitButton className={className} pending={saved ? t("common.removing") : t("common.saving")}>
        {saved ? <BookmarkCheck size={18} aria-hidden="true" /> : <Bookmark size={18} aria-hidden="true" />}
        {saved ? t("p.saved") : t("p.save")}
      </SubmitButton>
    </form>
  );
}
