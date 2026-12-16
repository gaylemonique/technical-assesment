import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { ClientsManager } from "@/features/clients/components/clients-manager";
import { ClientsSkeleton } from "@/features/clients/components/clients-skeleton";
import { listClients } from "@/features/clients/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Clients" };

export default function ClientsPage() {
  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Clients"
        description="Each client's tone and style notes shape every report Weekwrap drafts for them."
      />
      <Suspense fallback={<ClientsSkeleton />}>
        <ClientsLoader />
      </Suspense>
    </div>
  );
}

async function ClientsLoader() {
  const supabase = await createSupabaseServerClient();
  const clients = await listClients(supabase);
  return <ClientsManager clients={clients} />;
}
