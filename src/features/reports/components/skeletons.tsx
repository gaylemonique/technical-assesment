import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";

export function NewReportFormSkeleton() {
  return (
    <LoadingRegion label="Loading your clients" className="space-y-7">
      <div className="grid gap-5 sm:grid-cols-2">
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
      </div>
      <Skeleton className="h-80" />
      <Skeleton className="h-10 w-64" />
    </LoadingRegion>
  );
}

export function ReportListSkeleton() {
  return (
    <LoadingRegion
      label="Loading reports"
      className="divide-line bg-surface divide-y rounded-lg border border-transparent px-4 shadow-[var(--shadow-soft)] sm:px-5"
    >
      {Array.from({ length: 5 }, (_, index) => (
        <div key={index} className="space-y-2 py-4">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-4 w-1/3" />
        </div>
      ))}
    </LoadingRegion>
  );
}

export function ReportEditorSkeleton() {
  return (
    <LoadingRegion label="Loading report">
      <Skeleton className="h-4 w-16" />
      <div className="border-line mt-4 mb-8 space-y-3 border-b pb-6">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-5 w-40" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)]">
        <div className="space-y-6">
          <Skeleton className="h-12" />
          <Skeleton className="h-10" />
          <Skeleton className="h-28" />
          <Skeleton className="h-40" />
        </div>
        <Skeleton className="h-96" />
      </div>
    </LoadingRegion>
  );
}

export function UsageStatsSkeleton() {
  return (
    <LoadingRegion
      label="Loading insights"
      className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3"
    >
      {Array.from({ length: 5 }, (_, index) => (
        <div
          key={index}
          className="bg-surface space-y-3 rounded-lg border border-transparent p-4 shadow-[var(--shadow-soft)] sm:p-5"
        >
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-8 w-20" />
          <Skeleton className="h-4 w-full max-w-56" />
        </div>
      ))}
    </LoadingRegion>
  );
}
