"use client";

import dynamic from "next/dynamic";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const SqlLabClient = dynamic(() => import("@/components/sql-lab-client"), {
  ssr: false,
  loading: () => (
    <Card className="border-border/80 bg-card/85 shadow-2xl">
      <CardHeader className="space-y-3 text-center">
        <div className="mx-auto inline-flex rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium uppercase tracking-[0.24em] text-muted-foreground">
          SQL Lab
        </div>
        <CardTitle className="text-3xl">
          Loading your browser-side database engine
        </CardTitle>
      </CardHeader>
      <CardContent className="pb-8 text-center text-sm leading-7 text-muted-foreground">
        The playground is restoring your saved workspace, initializing
        `sql.js`, and preparing the seeded practice schemas locally.
      </CardContent>
    </Card>
  ),
});

type SqlLabShellProps = {
  initialExerciseId?: string;
  initialScenarioId?: string;
};

export default function SqlLabShell(props: SqlLabShellProps) {
  return <SqlLabClient {...props} />;
}
