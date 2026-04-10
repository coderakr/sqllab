import Link from "next/link";
import { ArrowRight, Command, Lightbulb, Workflow } from "lucide-react";

export default function GuidePage() {
  return (
    <main className="px-4 py-8 md:px-8 md:py-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-8">
        <section className="rounded-[2rem] border border-border/70 bg-card/85 p-8 shadow-lg">
          <p className="text-sm font-medium uppercase tracking-[0.24em] text-primary">
            Guide
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight">
            A cleaner workflow for using the SQL lab well.
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-8 text-muted-foreground">
            Start with the schema, work through one prompt at a time, and use
            the history and preview panels to iterate quickly instead of trying
            to solve everything from memory.
          </p>
        </section>

        <section className="grid gap-5 md:grid-cols-3">
          <div className="rounded-[1.8rem] border border-border/70 bg-card/82 p-6">
            <Workflow className="size-5 text-primary" />
            <h2 className="mt-4 text-xl font-semibold">1. Inspect first</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              Use the schema tab to understand table names, columns, and sample
              rows before writing the first query.
            </p>
          </div>
          <div className="rounded-[1.8rem] border border-border/70 bg-card/82 p-6">
            <Lightbulb className="size-5 text-primary" />
            <h2 className="mt-4 text-xl font-semibold">2. Solve in passes</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              Start with a broad `SELECT`, then add joins, filters, grouping,
              and ordering one layer at a time.
            </p>
          </div>
          <div className="rounded-[1.8rem] border border-border/70 bg-card/82 p-6">
            <Command className="size-5 text-primary" />
            <h2 className="mt-4 text-xl font-semibold">3. Move faster</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              Use `Ctrl/Cmd + Enter` to run quickly, then reload prior attempts
              from the saved history chips when comparing approaches.
            </p>
          </div>
        </section>

        <section className="rounded-[2rem] border border-border/70 bg-card/82 p-8">
          <h2 className="text-2xl font-semibold">Suggested learning path</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-border/70 bg-muted/35 p-5">
              <p className="text-sm font-medium">Corner Store</p>
              <p className="mt-2 text-sm leading-7 text-muted-foreground">
                Best for joins, totals, `GROUP BY`, and `HAVING`.
              </p>
            </div>
            <div className="rounded-2xl border border-border/70 bg-muted/35 p-5">
              <p className="text-sm font-medium">Studio Org Chart</p>
              <p className="mt-2 text-sm leading-7 text-muted-foreground">
                Best for self joins, averages, and department-based filters.
              </p>
            </div>
            <div className="rounded-2xl border border-border/70 bg-muted/35 p-5">
              <p className="text-sm font-medium">After-Hours Library</p>
              <p className="mt-2 text-sm leading-7 text-muted-foreground">
                Best for `NOT EXISTS`, `DISTINCT`, and date-aware queries.
              </p>
            </div>
          </div>

          <Link
            className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-primary transition hover:gap-3"
            href="/practice"
          >
            Go to the practice lab
            <ArrowRight className="size-4" />
          </Link>
        </section>
      </div>
    </main>
  );
}
