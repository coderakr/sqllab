import Link from "next/link";
import { ArrowRight, Database, LayoutList, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { SCENARIOS } from "@/lib/sql-lab/scenarios";
import { cn } from "@/lib/utils";

const LEVELS = ["Easy", "Medium", "Medium", "Hard"] as const;

const levelTone: Record<(typeof LEVELS)[number], string> = {
  Easy: "text-emerald-600 dark:text-emerald-300",
  Medium: "text-amber-500 dark:text-amber-300",
  Hard: "text-rose-500 dark:text-rose-300",
};

const problems = SCENARIOS.flatMap((scenario) =>
  scenario.exercises.map((exercise, index) => ({
    id: exercise.id,
    level: LEVELS[index] ?? "Medium",
    prompt: exercise.prompt,
    scenarioFocus: scenario.focus.slice(0, 2).join(" • "),
    scenarioId: scenario.id,
    scenarioTitle: scenario.title,
    title: exercise.title,
  }))
);

export default function Home() {
  return (
    <main className="px-4 py-5 md:px-8 md:py-6">
      <div className="mx-auto flex max-w-7xl flex-col gap-4">
        <section className="rounded-[2rem] border border-border/70 bg-card/90 p-5 shadow-sm md:p-6">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-background/70 px-3 py-1 text-xs font-medium uppercase tracking-[0.22em] text-muted-foreground">
                <LayoutList className="size-3.5 text-primary" />
                Problem List
              </div>

              <div className="space-y-2">
                <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
                  Solve SQL problems across three practice databases.
                </h1>
                <p className="max-w-3xl text-sm leading-7 text-muted-foreground md:text-base">
                  Pick a question, see the schema behind it, and jump straight
                  into the lab with the right dataset and exercise already
                  loaded.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">{problems.length} problems</Badge>
                <Badge variant="outline">{SCENARIOS.length} schemas</Badge>
                <Badge variant="secondary">Client-side SQL only</Badge>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 xl:min-w-[430px]">
              <div className="rounded-2xl border border-border/70 bg-background/60 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                  Store
                </p>
                <p className="mt-2 text-lg font-semibold">Sales and orders</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Practice joins, totals, grouping, and HAVING clauses.
                </p>
              </div>

              <div className="rounded-2xl border border-border/70 bg-background/60 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                  Company
                </p>
                <p className="mt-2 text-lg font-semibold">Teams and staffing</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Work through self joins, managers, and project assignments.
                </p>
              </div>

              <div className="rounded-2xl border border-border/70 bg-background/60 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                  Library
                </p>
                <p className="mt-2 text-lg font-semibold">Books and loans</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Explore date filters, subqueries, and multi-table lookups.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="overflow-hidden rounded-[2rem] border border-border/70 bg-card/92 shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-4 md:px-6">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Sparkles className="size-4 text-primary" />
                SQL Question Catalog
              </div>
              <p className="text-sm text-muted-foreground">
                Open any row to start that exercise inside the practice layout.
              </p>
            </div>

            <Link
              className="inline-flex items-center gap-2 rounded-2xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90"
              href="/practice"
            >
              Open Lab
              <ArrowRight className="size-4" />
            </Link>
          </div>

          <div className="hidden grid-cols-[72px_minmax(0,1.65fr)_220px_180px_110px] gap-4 border-b border-border/70 bg-muted/30 px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground md:grid">
            <div>#</div>
            <div>Title</div>
            <div>Schema</div>
            <div>Concepts</div>
            <div>Level</div>
          </div>

          <div className="divide-y divide-border/70">
            {problems.map((problem, index) => (
              <Link
                key={problem.id}
                className="group block transition hover:bg-accent/30"
                href={`/practice?scenario=${problem.scenarioId}&exercise=${problem.id}`}
              >
                <div className="grid gap-3 px-4 py-4 md:grid-cols-[72px_minmax(0,1.65fr)_220px_180px_110px] md:items-center md:gap-4 md:px-6">
                  <div className="text-sm font-medium text-muted-foreground">
                    {index + 1}.
                  </div>

                  <div className="min-w-0 space-y-1">
                    <p className="truncate text-sm font-medium transition group-hover:text-primary md:text-[15px]">
                      {problem.title}
                    </p>
                    <p className="line-clamp-2 text-sm leading-6 text-muted-foreground md:hidden">
                      {problem.prompt}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Database className="size-4 text-primary/80" />
                    <span>{problem.scenarioTitle}</span>
                  </div>

                  <div className="text-sm text-muted-foreground">
                    {problem.scenarioFocus}
                  </div>

                  <div
                    className={cn(
                      "text-sm font-semibold",
                      levelTone[problem.level]
                    )}
                  >
                    {problem.level}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
