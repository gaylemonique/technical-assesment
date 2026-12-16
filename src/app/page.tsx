import { cookies } from "next/headers";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { listClients } from "@/features/clients/queries";
import { listProjects } from "@/features/projects/queries";
import { shouldShowWelcome, WELCOME_COOKIE } from "@/features/onboarding/welcome";
import { HowItWorks } from "@/features/reports/components/how-it-works";
import { NewReportForm } from "@/features/reports/components/new-report-form";
import { NewReportFormSkeleton } from "@/features/reports/components/skeletons";
import { Welcome } from "@/features/reports/components/welcome";
import { SAMPLE_NOTES } from "@/features/reports/sample-notes";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <HomeLoader searchParams={searchParams} />
    </Suspense>
  );
}

async function HomeLoader({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const [params, cookieStore, supabase] = await Promise.all([
    searchParams,
    cookies(),
    createSupabaseServerClient(),
  ]);
  const [clients, projects] = await Promise.all([listClients(supabase), listProjects(supabase)]);

  // The welcome screen opens each visit (see features/onboarding/welcome.ts).
  if (
    shouldShowWelcome({
      welcomedThisSession: cookieStore.has(WELCOME_COOKIE),
      startParam: params.start,
      welcomeParam: params.welcome,
    })
  ) {
    // Every report belongs to a client, so having clients means a returning user.
    return <Welcome returning={clients.length > 0} />;
  }

  return (
    <div>
      <PageHeader
        title="New report"
        description="Paste your notes as they are, for an overseas client or one of their projects. Weekwrap turns them into the EOW or EOD report they read when their day starts."
      />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-8">
        {/* Below the form until there's room for a side column: on a phone the
            form is the job, and returning users shouldn't scroll past the steps. */}
        <aside className="order-last">
          <div className="lg:sticky lg:top-6">
            <HowItWorks />
          </div>
        </aside>
        {/* The form is the primary surface: white and lifted. The steps beside it are quieter. */}
        <Card>
          <NewReportForm
            clients={clients}
            projects={projects}
            initialNotes={params.sample === undefined ? "" : SAMPLE_NOTES}
          />
        </Card>
      </div>
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div>
      <div className="mb-8 space-y-3">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-5 w-96 max-w-full" />
      </div>
      <NewReportFormSkeleton />
    </div>
  );
}
