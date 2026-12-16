import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";
import { PalettePicker } from "@/features/settings/components/palette-picker";
import { SettingsForm } from "@/features/settings/components/settings-form";
import { getSettings } from "@/features/settings/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Settings"
        description="Make Weekwrap yours: how your reports sign off, and how the app looks."
      />
      <Suspense fallback={<SettingsSkeleton />}>
        <SettingsLoader />
      </Suspense>
    </div>
  );
}

async function SettingsLoader() {
  const supabase = await createSupabaseServerClient();
  const settings = await getSettings(supabase);
  return (
    <div className="space-y-5">
      <PalettePicker palette={settings.palette} />
      <SettingsForm settings={settings} />
    </div>
  );
}

function SettingsSkeleton() {
  return (
    <LoadingRegion label="Loading settings" className="space-y-5">
      <Skeleton className="h-40 rounded-lg" />
      <Skeleton className="h-64 rounded-lg" />
      <Skeleton className="h-72 rounded-lg" />
    </LoadingRegion>
  );
}
