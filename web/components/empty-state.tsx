import type { LucideIcon } from "lucide-react";

// What a box shows when it has nothing in it yet: a quiet icon, one line saying what will
// appear here, one line saying why it is empty, and the single next step. Calm, no art.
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
        className={`grid place-items-center shrink-0 rounded-full bg-sunken text-muted ${compact ? "size-10" : "size-12"}`}
      >
        <Icon size={compact ? 18 : 22} strokeWidth={1.75} />
      </span>
      <div className="grid gap-1.5 min-w-0 justify-items-start">
        <p className="font-semibold text-ink">{title}</p>
        {children && <div className="text-muted">{children}</div>}
        {actions && <div className="flex flex-wrap gap-2 mt-1.5">{actions}</div>}
      </div>
    </div>
  );
}
