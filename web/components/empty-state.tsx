import type { LucideIcon } from "lucide-react";

// What a box shows when it has nothing in it yet: a quiet icon, one line saying what will
// appear here, one line saying why it is empty, and the single next step. Calm: one festive ring, no art.
export function EmptyState({
  icon: Icon,
  title,
  children,
  actions,
  compact = false,
}: {
  icon: LucideIcon;
  title: string;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  compact?: boolean;
}) {
  return (
    <div className={`flex gap-4 items-start ${compact ? "py-2" : "py-4"}`} data-empty>
      <span
        aria-hidden="true"
        className={`relative grid place-items-center shrink-0 rounded-full bg-marigold-soft text-rose ${compact ? "size-11" : "size-14"}`}
      >
        <span className="absolute inset-1 rounded-full border border-dashed border-saffron/70" />
        <Icon size={compact ? 18 : 22} strokeWidth={1.75} />
      </span>
      <div className="grid gap-1.5 min-w-0 justify-items-start">
        <p className="font-semibold text-ink">{title}</p>
        {children && <div className="text-muted">{children}</div>}
        {/* Buttons here sit beside an icon on narrow phones: let long labels wrap instead of widening the page. */}
        {actions && <div className="flex flex-wrap gap-2 mt-1.5 max-w-full [&_.btn]:max-w-full [&_.btn]:whitespace-normal [&_.btn]:text-center">{actions}</div>}
      </div>
    </div>
  );
}
