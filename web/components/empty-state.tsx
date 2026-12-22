import type { LucideIcon } from "lucide-react";
import { Mark, type MarkName } from "./mark";

// What a box shows when it has nothing in it yet: a small picture, one line saying what will
// appear here, one line saying why it is empty, and the single next step.
export function EmptyState({
  icon: Icon,
  art,
  title,
  children,
  actions,
  compact = false,
}: {
  /** A quiet icon, for small boxes. Main empty screens pass `art` instead. */
  icon?: LucideIcon;
  art?: MarkName;
  title: string;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  compact?: boolean;
}) {
  return (
    <div className={art ? "flex flex-col items-center gap-4 py-5 text-center sm:flex-row sm:gap-7 sm:text-left" : `flex gap-4 items-start ${compact ? "py-2" : "py-4"}`} data-empty>
      {art ? <Mark name={art} className="size-32 sm:size-36" /> : Icon && (
        <span
          aria-hidden="true"
          className={`relative grid place-items-center shrink-0 rounded-full bg-marigold-soft text-rose ${compact ? "size-11" : "size-14"}`}
        >
          <span className="absolute inset-1 rounded-full border border-dashed border-saffron/70" />
          <Icon size={compact ? 18 : 22} strokeWidth={1.75} />
        </span>
      )}
      <div className={`grid gap-1.5 min-w-0 ${art ? "justify-items-center sm:justify-items-start" : "justify-items-start"}`}>
        <p className={art ? "font-display text-xl font-semibold text-ink text-balance" : "font-semibold text-ink"}>{title}</p>
        {children && <div className="text-muted text-pretty">{children}</div>}
        {/* Buttons may sit in a narrow column on phones: let long labels wrap instead of widening the page. */}
        {actions && <div className={`flex flex-wrap gap-2 mt-1.5 max-w-full [&_.btn]:max-w-full [&_.btn]:whitespace-normal [&_.btn]:text-center ${art ? "justify-center sm:justify-start" : ""}`}>{actions}</div>}
      </div>
    </div>
  );
}
