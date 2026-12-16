import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";

import { getClient } from "@/features/clients/queries";
import { ReportEditor } from "@/features/reports/components/report-editor";
import { ReportEditorSkeleton } from "@/features/reports/components/skeletons";
import { getReport } from "@/features/reports/queries";
import { getSettings } from "@/features/settings/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Report" };

export default function ReportPage({ params }: PageProps<"/reports/[id]">) {
  return (
    <Suspense fallback={<ReportEditorSkeleton />}>
      <ReportLoader params={params} />
    </Suspense>
  );
}

async function ReportLoader({ params }: Pick<PageProps<"/reports/[id]">, "params">) {
  const { id } = await params;
  // A malformed id can't match any report; skip the query.
  if (!z.uuid().safeParse(id).success) notFound();

  const supabase = await createSupabaseServerClient();
  const report = await getReport(supabase, id);
  if (!report) notFound();

  const [client, settings] = await Promise.all([
    getClient(supabase, report.clientId),
    getSettings(supabase),
  ]);
  return (
    <ReportEditor
      report={report}
      contactName={client?.contactName ?? null}
      sender={{ name: settings.displayName, signOff: settings.signOff }}
    />
  );
}
