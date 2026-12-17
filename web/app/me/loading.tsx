import { Bar, CardSkeleton, PageSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <PageSkeleton>
      <Bar className="h-10 w-64" />
      <div className="grid grid-cols-3 gap-3">
        {Array.from({ length: 3 }, (_, i) => <div key={i} className="card h-24 motion-safe:animate-pulse" />)}
      </div>
      <div className="card p-6 flex items-center gap-4">
        <div className="size-[74px] rounded-full bg-sunken motion-safe:animate-pulse" />
        <div className="grid gap-2 flex-1"><Bar className="h-4 w-40" /><Bar className="h-3 w-24" /></div>
      </div>
      <div className="grid gap-4 grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => <CardSkeleton key={i} />)}
      </div>
    </PageSkeleton>
  );
}
