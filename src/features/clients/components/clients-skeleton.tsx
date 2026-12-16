import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";

export function ClientsSkeleton() {
  return (
    <LoadingRegion label="Loading clients" className="space-y-5">
      <Skeleton className="h-10 w-32" />
      <div className="divide-line bg-surface divide-y rounded-lg border border-transparent px-4 shadow-[var(--shadow-soft)] sm:px-5">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="space-y-2 py-4">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-72" />
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}
