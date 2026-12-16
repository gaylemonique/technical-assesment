import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { buttonStyles } from "@/components/ui/button";
import { ReportList } from "@/features/reports/components/report-list";
import { ReportListSkeleton } from "@/features/reports/components/skeletons";
import { listReports } from "@/features/reports/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "History" };

export default function ReportsPage() {
  return (
    <div className="max-w-4xl">
      <PageHeader
        title="History"
        description="Every report you've generated, newest first."
        actions={
          <Link href="/" className={buttonStyles({ variant: "secondary" })}>
            New report
          </Link>
        }
      />
      <Suspense fallback={<ReportListSkeleton />}>
        <ReportsLoader />
      </Suspense>
    </div>
  );
}

async function ReportsLoader() {
  const supabase = await createSupabaseServerClient();
  const reports = await listReports(supabase);
  return <ReportList reports={reports} />;
}
