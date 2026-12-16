import { FileQuestion } from "lucide-react";
import Link from "next/link";

import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function ReportNotFound() {
  return (
    <EmptyState
      icon={FileQuestion}
      title="This report doesn't exist"
      description="It may have been deleted, or the link is from another account."
      action={
        <Link href="/reports" className={buttonStyles({ variant: "secondary" })}>
          Back to history
        </Link>
      }
      className="max-w-2xl"
    />
  );
}
