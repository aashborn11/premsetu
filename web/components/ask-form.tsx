"use client";

import { Send } from "lucide-react";
import { sendInterestAction } from "@/app/actions";
import { SubmitButton } from "./submit-button";
import { toast } from "./toaster";

/** One-tap "Send interest" on a card. In a list of suggestions the card then leaves, so a note says what happened and
    leads to the person's page, where the interest can still be taken back. */
export function AskForm({ id, label, text, sending, sent, view }: { id: string; label: string; text: string; sending: string; sent: string; view: string }) {
  return (
    <form className="ask-form pt-1.5" action={async (fd) => {
      await sendInterestAction(fd); // refused (daily limit, a block): the action moves to their page and nothing below runs
      toast({ text: sent, href: `/p/${id}`, link: view });
    }}>
      <input type="hidden" name="to" value={id} />
      <SubmitButton className="relative z-10 btn btn-secondary btn-sm w-full" pending={sending} label={label}>
        <Send size={15} aria-hidden="true" />{text}
      </SubmitButton>
    </form>
  );
}
