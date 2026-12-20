import { Bar, CardSkeleton, PageSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <PageSkeleton>
      <Bar className="h-10 w-72" />
      <div className="card p-4 flex items-center gap-3"><Bar className="size-10" /><Bar className="h-4 w-40" /></div>
      <div className="flex gap-2">{Array.from({ length: 4 }, (_, i) => <Bar key={i} className="h-9 w-28" />)}</div>
      <div className="grid gap-4 grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => <CardSkeleton key={i} />)}
      </div>
    </PageSkeleton>
  );
}
