"use client";

import { CircleAlert } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string"
      ? error.digest
      : null;

  return (
    <div role="alert" className="flex max-w-2xl flex-col items-start gap-4 py-6">
      <CircleAlert aria-hidden className="text-danger size-6" strokeWidth={1.5} />
      <div className="space-y-1">
        <h1 className="text-xl font-semibold">This page didn&apos;t load</h1>
        <p className="text-ink-muted">
          Something failed on our side. Your saved reports are safe. Try again, and if it keeps
          happening, refresh the page.
        </p>
        {digest && <p className="text-ink-muted text-sm">Error reference: {digest}</p>}
      </div>
      <Button onClick={() => retry()}>Try again</Button>
    </div>
  );
}
