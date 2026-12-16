// Shown while a page loads on a slow connection: a quiet outline, no spinner.
export default function Loading() {
  return (
    <div className="container-page py-10 grid gap-6" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading…</span>
      <div className="h-9 w-64 rounded-lg bg-sunken animate-pulse" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="card p-4 flex gap-4 items-center">
            <div className="size-16 rounded-xl bg-sunken animate-pulse" />
            <div className="grid gap-2 flex-1">
              <div className="h-4 w-2/3 rounded bg-sunken animate-pulse" />
              <div className="h-3 w-1/2 rounded bg-sunken animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
