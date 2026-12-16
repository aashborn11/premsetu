import { Bookmark, BookmarkCheck } from "lucide-react";
import { toggleSavedAction } from "@/app/actions";
import { SubmitButton } from "./submit-button";

/** Shortlist toggle. A plain form, so it works before JavaScript loads. */
export function SaveButton({ id, saved, className = "btn btn-secondary" }: { id: string; saved: boolean; className?: string }) {
  return (
    <form action={toggleSavedAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="save" value={saved ? "0" : "1"} />
      <SubmitButton className={className} pending={saved ? "Removing…" : "Saving…"}>
        {saved ? <BookmarkCheck size={18} aria-hidden="true" /> : <Bookmark size={18} aria-hidden="true" />}
        {saved ? "Saved" : "Save to shortlist"}
      </SubmitButton>
    </form>
  );
}
