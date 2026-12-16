import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";

export function ClientsSkeleton() {
  return (
    <LoadingRegion label="Loading clients" className="space-y-8">
      <Skeleton className="h-10 w-32" />
      <div className="border-line space-y-px overflow-hidden rounded-lg border">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="bg-surface space-y-2 px-5 py-4">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-72" />
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}
