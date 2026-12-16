import { Compass } from "lucide-react";
import Link from "next/link";

import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function NotFound() {
  return (
    <EmptyState
      icon={Compass}
      title="Page not found"
      description="The link may be old or mistyped."
      action={
        <Link href="/" className={buttonStyles({ variant: "secondary" })}>
          Write a new report
        </Link>
      }
      className="max-w-2xl"
    />
  );
}
