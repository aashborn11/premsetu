import { Bar, PageSkeleton } from "@/components/skeletons";

/** A profile while it loads: the arched photo and a few lines, the same shapes as the real page. */
export default function Loading() {
  return (
    <PageSkeleton>
      <div className="card p-2 sm:p-3 grid gap-5 sm:grid-cols-[17rem_1fr] md:grid-cols-[19rem_1fr] items-start max-w-5xl">
        <div className="aspect-square sm:aspect-[4/5] rounded-[14px] md:rounded-t-[999px] shimmer" aria-hidden="true" />
        <div className="grid gap-3 p-3">
          <Bar className="h-9 w-56" />
          <Bar className="h-4 w-40" />
          <div className="flex gap-2"><Bar className="h-7 w-24" /><Bar className="h-7 w-20" /><Bar className="h-7 w-28" /></div>
          <Bar className="h-4 w-full" />
          <Bar className="h-4 w-4/5" />
        </div>
      </div>
    </PageSkeleton>
  );
}
