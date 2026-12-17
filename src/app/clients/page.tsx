import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { ClientsManager } from "@/features/clients/components/clients-manager";
import { ClientsSkeleton } from "@/features/clients/components/clients-skeleton";
import { listClients } from "@/features/clients/queries";
import { listProjects } from "@/features/projects/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Clients" };

export default function ClientsPage() {
  return (
    <div>
      <PageHeader
        title="Clients"
        description="The US founders and small businesses you support. Each one's tone and style notes shape every report Weekwrap drafts for them, and projects keep a separate history for each piece of work."
      />
      <Suspense fallback={<ClientsSkeleton />}>
        <ClientsLoader />
      </Suspense>
    </div>
  );
}

async function ClientsLoader() {
  const supabase = await createSupabaseServerClient();
  const [clients, projects] = await Promise.all([listClients(supabase), listProjects(supabase)]);
  return <ClientsManager clients={clients} projects={projects} />;
}
