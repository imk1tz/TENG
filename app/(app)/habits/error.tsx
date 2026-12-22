"use client";

import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";

export default function HabitsError({ reset }: { error: Error; reset: () => void }) {
  return (
    <>
      <PageHeader title="Habits" />
      <div className="flex flex-col gap-3 rounded-2xl border border-dashed px-6 py-10 text-center">
        <p className="text-lg font-medium">Your habits couldn&rsquo;t load</p>
        <p className="text-sm text-muted-foreground">
          Check your connection. If you just set up the app, the database tables may not be created yet (see the setup
          guide).
        </p>
        <Button variant="outline" size="lg" className="mx-auto mt-2 h-11" onClick={reset}>
          Try again
        </Button>
      </div>
    </>
  );
}
