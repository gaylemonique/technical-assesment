import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { listClients } from "@/features/clients/queries";
import { NewReportForm } from "@/features/reports/components/new-report-form";
import { NewReportFormSkeleton } from "@/features/reports/components/skeletons";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default function NewReportPage() {
  return (
    <div className="max-w-3xl">
      <PageHeader
        title="New report"
        description="Paste this week's notes as they are. Weekwrap turns them into a report your client can read in a minute."
      />
      <Suspense fallback={<NewReportFormSkeleton />}>
        <NewReportLoader />
      </Suspense>
    </div>
  );
}

async function NewReportLoader() {
  const supabase = await createSupabaseServerClient();
  const clients = await listClients(supabase);
  return <NewReportForm clients={clients} />;
}
