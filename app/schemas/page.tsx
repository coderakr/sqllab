import Link from "next/link";
import { ArrowRight, Database, Layers3 } from "lucide-react";

import { SCENARIOS } from "@/lib/sql-lab/scenarios";

export default function SchemasPage() {
  return (
    <main className="px-4 py-8 md:px-8 md:py-10">
      <div className="mx-auto flex max-w-7xl flex-col gap-8">
        <section className="rounded-[2rem] border border-border/70 bg-card/85 p-8 shadow-lg">
          <p className="text-sm font-medium uppercase tracking-[0.24em] text-primary">
            Schemas
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight">
            Explore the datasets before you open the editor.
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-8 text-muted-foreground">
            Each scenario is intentionally small, but still rich enough to
            practice joins, aggregates, subqueries, and filtering patterns.
          </p>
        </section>

        <section className="grid gap-5 xl:grid-cols-3">
          {SCENARIOS.map((scenario) => (
            <article
              key={scenario.id}
              className="rounded-[1.8rem] border border-border/70 bg-card/82 p-6 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium uppercase tracking-[0.22em] text-primary">
                    {scenario.id}
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold">
                    {scenario.title}
                  </h2>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">
                    {scenario.subtitle}
                  </p>
                </div>
                <span className="rounded-full bg-primary/12 p-3 text-primary">
                  <Database className="size-5" />
                </span>
              </div>

              <p className="mt-5 text-sm leading-7 text-muted-foreground">
                {scenario.description}
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                {scenario.focus.map((item) => (
                  <span
                    key={`${scenario.id}-${item}`}
                    className="rounded-full border border-border/70 bg-muted px-3 py-1 text-xs font-medium"
                  >
                    {item}
                  </span>
                ))}
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-border/70 bg-muted/35 p-4">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Layers3 className="size-4 text-primary" />
                    Tables
                  </div>
                  <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                    {scenario.tables.map((table) => (
                      <li key={`${scenario.id}-${table.name}`}>{table.name}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl border border-border/70 bg-muted/35 p-4">
                  <p className="text-sm font-medium">Exercises</p>
                  <p className="mt-3 text-4xl font-semibold">
                    {scenario.exercises.length}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Guided prompts for this schema
                  </p>
                </div>
              </div>

              <Link
                className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-primary transition hover:gap-3"
                href="/practice"
              >
                Open in practice
                <ArrowRight className="size-4" />
              </Link>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
