import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { UsageStatsSkeleton } from "@/features/reports/components/skeletons";
import { UsageStatsView } from "@/features/reports/components/usage-stats";
import { getUsageStats } from "@/features/reports/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Insights" };

export default function InsightsPage() {
  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Insights"
        description="Is Weekwrap saving you time? These numbers come from the reports you generate and copy."
      />
      <Suspense fallback={<UsageStatsSkeleton />}>
        <InsightsLoader />
      </Suspense>
    </div>
  );
}

async function InsightsLoader() {
  const supabase = await createSupabaseServerClient();
  const stats = await getUsageStats(supabase);
  return <UsageStatsView stats={stats} />;
}
