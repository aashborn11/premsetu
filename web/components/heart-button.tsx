"use client";

import { useOptimistic } from "react";
import { Heart } from "lucide-react";
import { toggleSavedAction } from "@/app/actions";

/** Shortlist heart on a card. A plain form (works before JavaScript loads); flips at once with JS. */
export function HeartButton({ id, saved, saveLabel, unsaveLabel }: { id: string; saved: boolean; saveLabel: string; unsaveLabel: string }) {
  const [on, setOn] = useOptimistic(saved);
  return (
    <form
      action={async (fd) => { setOn(!on); await toggleSavedAction(fd); }}
      className="absolute top-2.5 right-2.5 z-10"
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="save" value={on ? "0" : "1"} />
      <button
        type="submit"
        aria-label={on ? unsaveLabel : saveLabel}
        aria-pressed={on}
        className={`grid place-items-center size-10 rounded-full backdrop-blur shadow-[0_2px_8px_rgb(0_0_0/0.15)] transition-transform active:scale-90 cursor-pointer ${on ? "bg-rose text-white" : "bg-white/90 text-ink hover:text-rose"}`}
      >
        <Heart size={19} fill={on ? "currentColor" : "none"} strokeWidth={2.2} aria-hidden="true" />
      </button>
    </form>
  );
}
