"use client";

import { startTransition, useEffect, useRef, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  CircleAlert,
  Database,
  History,
  Play,
  RefreshCcw,
  Sparkles,
  TerminalSquare,
} from "lucide-react";
import type { Database as SqlDatabase, QueryExecResult, SqlJsStatic, SqlValue } from "sql.js";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ScrollArea,
} from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  DEFAULT_SCENARIO_ID,
  SCENARIO_MAP,
  SCENARIOS,
} from "@/lib/sql-lab/scenarios";
import { cn } from "@/lib/utils";
import type {
  ExerciseDefinition,
  ExerciseRunStatus,
  LabScenario,
  PersistedWorkspace,
  PrimitiveCell,
  QueryExecutionResult,
  ScenarioId,
  TablePreview,
} from "@/lib/sql-lab/types";

const STORAGE_KEY = "sql-lab-workspaces/v1";
const MAX_HISTORY_ITEMS = 8;

function createSeedDatabase(sqlJs: SqlJsStatic, scenario: LabScenario) {
  const database = new sqlJs.Database();
  database.exec(scenario.seedSql);
  return database;
}

function toBase64(bytes: Uint8Array) {
  let binary = "";

  for (let index = 0; index < bytes.length; index += 1) {
    binary += String.fromCharCode(bytes[index]);
  }

  return window.btoa(binary);
}

function fromBase64(value: string) {
  const binary = window.atob(value);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return bytes;
}

function serializeDatabase(database: SqlDatabase) {
  return toBase64(database.export());
}

function normalizeCell(value: SqlValue): PrimitiveCell {
  if (value === null) {
    return null;
  }

  if (typeof value === "bigint") {
    return value.toString();
  }

  if (value instanceof Uint8Array) {
    return `blob(${value.byteLength} bytes)`;
  }

  return value;
}

function normalizeRows(results: SqlValue[][]) {
  return results.map((row) => row.map(normalizeCell));
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === "string") {
    return error;
  }

  return "Unknown SQL error";
}

function formatDuration(durationMs: number) {
  if (durationMs < 1) {
    return "<1 ms";
  }

  if (durationMs < 1000) {
    return `${durationMs.toFixed(1)} ms`;
  }

  return `${(durationMs / 1000).toFixed(2)} s`;
}

function formatSavedTime(timestamp: number | null) {
  if (!timestamp) {
    return "Waiting for first save";
  }

  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(timestamp);
}

function getComparableCell(value: PrimitiveCell) {
  if (value === null) {
    return "null";
  }

  if (typeof value === "number") {
    return Number.isInteger(value)
      ? value.toString()
      : value.toFixed(6).replace(/0+$/, "").replace(/\.$/, "");
  }

  return value;
}

function getComparableRows(rows: PrimitiveCell[][], orderSensitive?: boolean) {
  const normalized = rows.map((row) => row.map(getComparableCell));

  if (orderSensitive) {
    return normalized;
  }

  return normalized.sort((left, right) =>
    JSON.stringify(left).localeCompare(JSON.stringify(right))
  );
}

function isReadOnlyQuery(sql: string) {
  const trimmed = sql.replace(/^\s*(--.*\n)*/g, "").trim().toLowerCase();
  return trimmed.startsWith("select") || trimmed.startsWith("with");
}

function getDefaultExerciseId(
  scenario: LabScenario,
  completedExerciseIds: string[]
) {
  const nextIncomplete = scenario.exercises.find(
    (exercise) => !completedExerciseIds.includes(exercise.id)
  );

  return nextIncomplete?.id ?? scenario.exercises[0].id;
}

function getPreviewMap(database: SqlDatabase, scenario: LabScenario) {
  const previews: Record<string, TablePreview> = {};

  for (const table of scenario.tables) {
    try {
      const [result] = database.exec(table.previewSql);
      previews[table.name] = {
        columns: result?.columns ?? [],
        rows: result ? normalizeRows(result.values.slice(0, 4)) : [],
      };
    } catch (error) {
      previews[table.name] = {
        columns: [],
        error: getErrorMessage(error),
        rows: [],
      };
    }
  }

  return previews;
}

function buildResult(
  resultSets: QueryExecResult[],
  rowCount: number,
  durationMs: number
): QueryExecutionResult {
  if (resultSets.length > 0) {
    const primaryResult = resultSets[0];
    const rows = normalizeRows(primaryResult.values);
    const suffix =
      resultSets.length > 1
        ? ` Showing the first of ${resultSets.length} result sets.`
        : "";

    return {
      kind: "select",
      columns: primaryResult.columns,
      durationMs,
      exerciseStatus: null,
      extraResultSets: Math.max(resultSets.length - 1, 0),
      message: `Returned ${rows.length} row${rows.length === 1 ? "" : "s"} in ${formatDuration(durationMs)}.${suffix}`,
      rowCount: rows.length,
      rows,
    };
  }

  return {
    kind: "mutation",
    columns: [],
    durationMs,
    exerciseStatus: null,
    extraResultSets: 0,
    message:
      rowCount > 0
        ? `Statement executed in ${formatDuration(durationMs)}. ${rowCount} row${rowCount === 1 ? "" : "s"} changed.`
        : `Statement executed in ${formatDuration(durationMs)}.`,
    rowCount,
    rows: [],
  };
}

function buildErrorResult(message: string, durationMs: number) {
  return {
    kind: "error",
    columns: [],
    durationMs,
    error: message,
    exerciseStatus: null,
    extraResultSets: 0,
    message: "The SQL engine rejected that query.",
    rowCount: 0,
    rows: [],
  } satisfies QueryExecutionResult;
}

function validateExercise(
  sqlJs: SqlJsStatic,
  scenario: LabScenario,
  exercise: ExerciseDefinition,
  sql: string
): ExerciseRunStatus {
  if (!isReadOnlyQuery(sql)) {
    return {
      exerciseId: exercise.id,
      outcome: "failed",
      message:
        "Exercise validation expects a SELECT-style answer checked against the original seed data.",
    };
  }

  const userValidationDatabase = createSeedDatabase(sqlJs, scenario);
  const expectedValidationDatabase = createSeedDatabase(sqlJs, scenario);

  try {
    const [userResult] = userValidationDatabase.exec(sql);
    const [expectedResult] = expectedValidationDatabase.exec(exercise.checkerSql);

    if (!userResult) {
      return {
        exerciseId: exercise.id,
        outcome: "failed",
        message: "This exercise expects a query that returns rows.",
      };
    }

    const actualColumns = userResult.columns;
    const expectedColumns = exercise.expectedColumns.length
      ? exercise.expectedColumns
      : expectedResult.columns;

    if (JSON.stringify(actualColumns) !== JSON.stringify(expectedColumns)) {
      return {
        exerciseId: exercise.id,
        outcome: "failed",
        message:
          "The result columns do not match yet. Check aliases and column order.",
      };
    }

    const actualRows = getComparableRows(
      normalizeRows(userResult.values),
      exercise.orderSensitive
    );
    const expectedRows = getComparableRows(
      normalizeRows(expectedResult.values),
      exercise.orderSensitive
    );

    if (JSON.stringify(actualRows) !== JSON.stringify(expectedRows)) {
      return {
        exerciseId: exercise.id,
        outcome: "failed",
        message:
          "The query ran successfully, but its result set does not match the exercise answer.",
      };
    }

    return {
      exerciseId: exercise.id,
      outcome: "passed",
      message: "Exercise passed. Your query matches the reference answer.",
    };
  } catch (error) {
    return {
      exerciseId: exercise.id,
      outcome: "failed",
      message: `Exercise check failed: ${getErrorMessage(error)}`,
    };
  } finally {
    userValidationDatabase.close();
    expectedValidationDatabase.close();
  }
}

function getFreshWorkspace(sqlJs: SqlJsStatic, scenario: LabScenario) {
  const database = createSeedDatabase(sqlJs, scenario);
  const workspace: PersistedWorkspace = {
    completedExerciseIds: [],
    history: [],
    queryDraft: scenario.starterQuery,
    scenarioId: scenario.id,
    selectedExerciseId: scenario.exercises[0].id,
    serializedDatabase: serializeDatabase(database),
  };

  return { database, workspace };
}

function restoreWorkspace(
  sqlJs: SqlJsStatic,
  scenario: LabScenario,
  storedWorkspaces: Partial<Record<ScenarioId, PersistedWorkspace>>
) {
  const storedWorkspace = storedWorkspaces[scenario.id];

  if (!storedWorkspace) {
    return getFreshWorkspace(sqlJs, scenario);
  }

  try {
    const database = new sqlJs.Database(
      fromBase64(storedWorkspace.serializedDatabase)
    );
    const completedExerciseIds = Array.isArray(
      storedWorkspace.completedExerciseIds
    )
      ? storedWorkspace.completedExerciseIds.filter((exerciseId) =>
          scenario.exercises.some((exercise) => exercise.id === exerciseId)
        )
      : [];
    const history = Array.isArray(storedWorkspace.history)
      ? storedWorkspace.history.filter(
          (query): query is string => typeof query === "string"
        )
      : [];
    const selectedExerciseId = scenario.exercises.some(
      (exercise) => exercise.id === storedWorkspace.selectedExerciseId
    )
      ? storedWorkspace.selectedExerciseId
      : getDefaultExerciseId(scenario, completedExerciseIds);

    return {
      database,
      workspace: {
        completedExerciseIds,
        history: history.slice(0, MAX_HISTORY_ITEMS),
        queryDraft:
          typeof storedWorkspace.queryDraft === "string" &&
          storedWorkspace.queryDraft.trim().length > 0
            ? storedWorkspace.queryDraft
            : scenario.starterQuery,
        scenarioId: scenario.id,
        selectedExerciseId,
        serializedDatabase: storedWorkspace.serializedDatabase,
      },
    };
  } catch {
    return getFreshWorkspace(sqlJs, scenario);
  }
}

function readStoredWorkspaces() {
  try {
    const rawValue = window.localStorage.getItem(STORAGE_KEY);

    if (!rawValue) {
      return {};
    }

    return JSON.parse(rawValue) as Partial<Record<ScenarioId, PersistedWorkspace>>;
  } catch {
    return {};
  }
}

function getHistory(history: string[], nextQuery: string) {
  const trimmedQuery = nextQuery.trim();

  if (!trimmedQuery) {
    return history;
  }

  return [trimmedQuery, ...history.filter((query) => query !== trimmedQuery)].slice(
    0,
    MAX_HISTORY_ITEMS
  );
}

function getExerciseById(scenario: LabScenario, exerciseId: string) {
  return (
    scenario.exercises.find((exercise) => exercise.id === exerciseId) ??
    scenario.exercises[0]
  );
}

function getPersistenceBadge(persistState: "error" | "loading" | "saved") {
  switch (persistState) {
    case "error":
      return {
        label: "Storage unavailable",
        variant: "warning" as const,
      };
    case "saved":
      return {
        label: "Saved locally",
        variant: "success" as const,
      };
    default:
      return {
        label: "Preparing workspace",
        variant: "secondary" as const,
      };
  }
}

function getResultTone(result: QueryExecutionResult | undefined) {
  if (!result) {
    return "border-border/70 bg-muted/30";
  }

  if (result.kind === "error") {
    return "border-red-500/30 bg-red-500/8";
  }

  return "border-emerald-500/25 bg-emerald-500/8";
}

type SqlLabClientProps = {
  initialExerciseId?: string;
  initialScenarioId?: string;
};

export default function SqlLabClient({
  initialExerciseId,
  initialScenarioId,
}: SqlLabClientProps) {
  const resolvedInitialScenarioId =
    initialScenarioId && initialScenarioId in SCENARIO_MAP
      ? (initialScenarioId as ScenarioId)
      : DEFAULT_SCENARIO_ID;
  const [activeScenarioId, setActiveScenarioId] =
    useState<ScenarioId>(resolvedInitialScenarioId);
  const [isRunning, setIsRunning] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const [persistState, setPersistState] = useState<
    "error" | "loading" | "saved"
  >("loading");
  const [previewsByScenario, setPreviewsByScenario] = useState<
    Partial<Record<ScenarioId, Record<string, TablePreview>>>
  >({});
  const [resultsByScenario, setResultsByScenario] = useState<
    Partial<Record<ScenarioId, QueryExecutionResult>>
  >({});
  const [runtimeError, setRuntimeError] = useState<string | null>(null);
  const [runtimeReady, setRuntimeReady] = useState(false);
  const [revealedHints, setRevealedHints] = useState<Record<string, boolean>>(
    {}
  );
  const [sqlJs, setSqlJs] = useState<SqlJsStatic | null>(null);
  const [workspaces, setWorkspaces] =
    useState<Record<ScenarioId, PersistedWorkspace> | null>(null);
  const appliedRouteSelectionRef = useRef<string | null>(null);
  const databasesRef = useRef<Partial<Record<ScenarioId, SqlDatabase>>>({});

  useEffect(() => {
    let cancelled = false;
    const databaseRegistry = databasesRef.current;

    async function loadRuntime() {
      try {
        const initSqlJs = (await import("sql.js")).default;
        const sqlModule = await initSqlJs({
          locateFile: () => "/sql-wasm.wasm",
        });

        if (cancelled) {
          return;
        }

        const storedWorkspaces = readStoredWorkspaces();
        const nextWorkspaces = {} as Record<ScenarioId, PersistedWorkspace>;
        const nextPreviews = {} as Partial<
          Record<ScenarioId, Record<string, TablePreview>>
        >;

        for (const scenario of SCENARIOS) {
          const restoredState = restoreWorkspace(
            sqlModule,
            scenario,
            storedWorkspaces
          );
          databaseRegistry[scenario.id] = restoredState.database;
          nextPreviews[scenario.id] = getPreviewMap(
            restoredState.database,
            scenario
          );
          nextWorkspaces[scenario.id] = restoredState.workspace;
        }

        setSqlJs(sqlModule);
        setPreviewsByScenario(nextPreviews);
        setRuntimeReady(true);
        setWorkspaces(nextWorkspaces);
      } catch (error) {
        if (!cancelled) {
          setRuntimeError(getErrorMessage(error));
        }
      }
    }

    void loadRuntime();

    return () => {
      cancelled = true;

      for (const database of Object.values(databaseRegistry)) {
        database?.close();
      }
    };
  }, []);

  useEffect(() => {
    if (!runtimeReady || !workspaces) {
      return;
    }

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workspaces));
      setLastSavedAt(Date.now());
      setPersistState("saved");
    } catch {
      setPersistState("error");
    }
  }, [runtimeReady, workspaces]);

  useEffect(() => {
    if (!runtimeReady || !workspaces) {
      return;
    }

    const selectionKey = `${resolvedInitialScenarioId}:${initialExerciseId ?? ""}`;

    if (appliedRouteSelectionRef.current === selectionKey) {
      return;
    }

    const targetScenario = SCENARIO_MAP[resolvedInitialScenarioId];
    setActiveScenarioId(resolvedInitialScenarioId);

    if (initialExerciseId) {
      const hasExercise = targetScenario.exercises.some(
        (exercise) => exercise.id === initialExerciseId
      );

      if (hasExercise) {
        setWorkspaces((currentWorkspaces) => {
          if (!currentWorkspaces) {
            return currentWorkspaces;
          }

          return {
            ...currentWorkspaces,
            [resolvedInitialScenarioId]: {
              ...currentWorkspaces[resolvedInitialScenarioId],
              selectedExerciseId: initialExerciseId,
            },
          };
        });
        setResultsByScenario((currentResults) => {
          const nextResults = { ...currentResults };
          delete nextResults[resolvedInitialScenarioId];
          return nextResults;
        });
      }
    }

    appliedRouteSelectionRef.current = selectionKey;
  }, [
    initialExerciseId,
    resolvedInitialScenarioId,
    runtimeReady,
    workspaces,
  ]);

  const activeScenario = SCENARIO_MAP[activeScenarioId];
  const activeWorkspace = workspaces?.[activeScenarioId] ?? null;
  const activeResult = resultsByScenario[activeScenarioId];
  const activePreviews = previewsByScenario[activeScenarioId] ?? {};
  const activeExercise = activeWorkspace
    ? getExerciseById(activeScenario, activeWorkspace.selectedExerciseId)
    : activeScenario.exercises[0];
  const activeExerciseIndex = activeScenario.exercises.findIndex(
    (exercise) => exercise.id === activeExercise.id
  );
  const isHintRevealed = revealedHints[activeExercise.id] ?? false;
  const persistenceBadge = getPersistenceBadge(persistState);
  const queryLineCount = Math.max(
    (activeWorkspace?.queryDraft ?? activeScenario.starterQuery).split("\n").length,
    1
  );

  function updateWorkspace(
    scenarioId: ScenarioId,
    updater: (workspace: PersistedWorkspace) => PersistedWorkspace
  ) {
    setWorkspaces((currentWorkspaces) => {
      if (!currentWorkspaces) {
        return currentWorkspaces;
      }

      return {
        ...currentWorkspaces,
        [scenarioId]: updater(currentWorkspaces[scenarioId]),
      };
    });
  }

  function clearResult(scenarioId: ScenarioId) {
    setResultsByScenario((currentResults) => {
      const nextResults = { ...currentResults };
      delete nextResults[scenarioId];
      return nextResults;
    });
  }

  function handleRunQuery() {
    if (!activeWorkspace || !sqlJs) {
      return;
    }

    const database = databasesRef.current[activeScenarioId];

    if (!database) {
      setResultsByScenario((currentResults) => ({
        ...currentResults,
        [activeScenarioId]: buildErrorResult(
          "The in-browser database is not ready yet.",
          0
        ),
      }));
      return;
    }

    setIsRunning(true);
    const startedAt = performance.now();

    try {
      const resultSets = database.exec(activeWorkspace.queryDraft);
      const durationMs = performance.now() - startedAt;
      const nextResult = buildResult(
        resultSets,
        database.getRowsModified(),
        durationMs
      );
      const exerciseStatus = validateExercise(
        sqlJs,
        activeScenario,
        activeExercise,
        activeWorkspace.queryDraft
      );
      const completedExerciseIds =
        exerciseStatus.outcome === "passed" &&
        !activeWorkspace.completedExerciseIds.includes(exerciseStatus.exerciseId)
          ? [...activeWorkspace.completedExerciseIds, exerciseStatus.exerciseId]
          : activeWorkspace.completedExerciseIds;
      const selectedExerciseId =
        exerciseStatus.outcome === "passed"
          ? getDefaultExerciseId(activeScenario, completedExerciseIds)
          : activeWorkspace.selectedExerciseId;

      updateWorkspace(activeScenarioId, (workspace) => ({
        ...workspace,
        completedExerciseIds,
        history: getHistory(workspace.history, workspace.queryDraft),
        selectedExerciseId,
        serializedDatabase: serializeDatabase(database),
      }));

      setPreviewsByScenario((currentPreviews) => ({
        ...currentPreviews,
        [activeScenarioId]: getPreviewMap(database, activeScenario),
      }));
      setResultsByScenario((currentResults) => ({
        ...currentResults,
        [activeScenarioId]: {
          ...nextResult,
          exerciseStatus,
        },
      }));
    } catch (error) {
      const durationMs = performance.now() - startedAt;
      setResultsByScenario((currentResults) => ({
        ...currentResults,
        [activeScenarioId]: buildErrorResult(getErrorMessage(error), durationMs),
      }));
    } finally {
      setIsRunning(false);
    }
  }

  function handleResetDatabase() {
    if (!activeWorkspace || !sqlJs) {
      return;
    }

    const previousDatabase = databasesRef.current[activeScenarioId];
    const freshDatabase = createSeedDatabase(sqlJs, activeScenario);
    databasesRef.current[activeScenarioId] = freshDatabase;
    previousDatabase?.close();

    updateWorkspace(activeScenarioId, (workspace) => ({
      ...workspace,
      queryDraft: activeScenario.starterQuery,
      selectedExerciseId: getDefaultExerciseId(
        activeScenario,
        workspace.completedExerciseIds
      ),
      serializedDatabase: serializeDatabase(freshDatabase),
    }));

    setPreviewsByScenario((currentPreviews) => ({
      ...currentPreviews,
      [activeScenarioId]: getPreviewMap(freshDatabase, activeScenario),
    }));
    setResultsByScenario((currentResults) => ({
      ...currentResults,
      [activeScenarioId]: {
        kind: "mutation",
        columns: [],
        durationMs: 0,
        exerciseStatus: null,
        extraResultSets: 0,
        message:
          "Database reset to the original seed. The starter query is ready to run again.",
        rowCount: 0,
        rows: [],
      },
    }));
  }

  if (runtimeError) {
    return (
      <Card className="border-red-500/20 bg-card/90">
        <CardHeader className="space-y-3">
          <Badge variant="warning" className="w-fit">
            SQL runtime error
          </Badge>
          <CardTitle className="text-3xl">
            The browser SQL engine could not start
          </CardTitle>
          <CardDescription className="text-base leading-7">
            {runtimeError}
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (!runtimeReady || !activeWorkspace) {
    return (
      <Card className="border-border/70 bg-card/85">
        <CardHeader className="space-y-3">
          <Badge className="w-fit">Preparing SQL Lab</Badge>
          <CardTitle className="text-3xl">
            Restoring your practice workspace
          </CardTitle>
          <CardDescription className="text-base leading-7">
            Loading `sql.js`, rebuilding your local schemas, and restoring
            saved drafts directly in the browser.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <div className="rounded-[24px] border border-border/70 bg-card/94 px-4 py-4 shadow-sm lg:px-5">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div className="min-w-0 space-y-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-border/70 bg-background/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
                <TerminalSquare className="size-4 text-primary" />
              </div>

              <div className="min-w-0">
                <p className="text-base font-semibold tracking-tight">
                  SQL Practice
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  {activeExercise.title}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">{activeScenario.title}</Badge>
              <Badge variant={persistenceBadge.variant}>
                {persistenceBadge.label}
              </Badge>
              <Badge variant="secondary">
                {activeWorkspace.completedExerciseIds.length}/
                {activeScenario.exercises.length} solved
              </Badge>
              <span className="text-xs text-muted-foreground">
                Saved {formatSavedTime(lastSavedAt)}
              </span>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2 xl:min-w-[860px] xl:grid-cols-[minmax(0,1.2fr)_minmax(260px,0.78fr)_auto] xl:items-end">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <BookOpen className="size-4 text-primary" />
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-muted-foreground">
                  Question
                </p>
                <span className="text-xs text-muted-foreground">
                  Active exercise
                </span>
              </div>

              <Select
                value={activeWorkspace.selectedExerciseId}
                onValueChange={(value) => {
                  updateWorkspace(activeScenarioId, (workspace) => ({
                    ...workspace,
                    selectedExerciseId: value,
                  }));
                  clearResult(activeScenarioId);
                }}
              >
                <SelectTrigger className="h-12 rounded-2xl border-border/60 bg-background/72 px-4 text-left font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] [&>span]:truncate">
                  <SelectValue placeholder="Choose an exercise" />
                </SelectTrigger>
                <SelectContent>
                  {activeScenario.exercises.map((exercise, index) => {
                    const isCompleted = activeWorkspace.completedExerciseIds.includes(
                      exercise.id
                    );

                    return (
                      <SelectItem key={exercise.id} value={exercise.id}>
                        {index + 1}. {exercise.title}
                        {isCompleted ? " • Passed" : ""}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Database className="size-4 text-primary" />
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-muted-foreground">
                  Schema
                </p>
                <span className="text-xs text-muted-foreground">
                  Underlying database
                </span>
              </div>

              <Select
                value={activeScenarioId}
                onValueChange={(value) => {
                  startTransition(() => {
                    setActiveScenarioId(value as ScenarioId);
                  });
                }}
              >
                <SelectTrigger className="h-12 rounded-2xl border-border/60 bg-background/72 px-4 text-left font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] [&>span]:truncate">
                  <SelectValue placeholder="Choose a schema" />
                </SelectTrigger>
                <SelectContent>
                  {SCENARIOS.map((scenario) => (
                    <SelectItem key={scenario.id} value={scenario.id}>
                      {scenario.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-2 md:col-span-2 xl:col-span-1 xl:self-end xl:justify-end">
              <Button
                className="h-12 rounded-2xl px-5"
                variant="outline"
                onClick={() => {
                  updateWorkspace(activeScenarioId, (workspace) => ({
                    ...workspace,
                    queryDraft: activeScenario.starterQuery,
                  }));
                }}
              >
                Starter Query
              </Button>
              <Button
                className="h-12 rounded-2xl px-5"
                variant="outline"
                onClick={handleResetDatabase}
              >
                <RefreshCcw className="size-4" />
                Reset
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-3 xl:grid-cols-[minmax(380px,0.82fr)_minmax(0,1.18fr)]">
        <section className="min-h-[700px] overflow-hidden rounded-[22px] border border-border/70 bg-card/94 shadow-sm xl:h-[calc(100vh-8.7rem)]">
          <Tabs
            defaultValue="description"
            className="flex h-full min-h-0 flex-col gap-0"
          >
            <div className="border-b border-border/70 px-3 py-2.5">
              <TabsList className="grid h-auto w-full grid-cols-3 rounded-xl bg-muted/45">
                <TabsTrigger value="description" className="gap-2">
                  <BookOpen className="size-4" />
                  Description
                </TabsTrigger>
                <TabsTrigger value="schema" className="gap-2">
                  <Database className="size-4" />
                  Schema
                </TabsTrigger>
                <TabsTrigger value="history" className="gap-2">
                  <History className="size-4" />
                  History
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="description" className="mt-0 min-h-0 flex-1">
              <ScrollArea className="h-[60vh] xl:h-full">
                <div className="space-y-6 px-5 py-5">
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{activeScenario.title}</Badge>
                      <Badge variant="secondary">
                        Exercise {activeExerciseIndex + 1}
                      </Badge>
                      <Badge
                        variant={
                          activeWorkspace.completedExerciseIds.includes(
                            activeExercise.id
                          )
                            ? "success"
                            : "secondary"
                        }
                      >
                        {activeWorkspace.completedExerciseIds.includes(
                          activeExercise.id
                        )
                          ? "Passed"
                          : "In progress"}
                      </Badge>
                    </div>

                    <div className="space-y-2">
                      <h1 className="text-2xl font-semibold tracking-tight xl:text-[2rem]">
                        {activeExercise.title}
                      </h1>
                      <p className="text-sm leading-7 text-muted-foreground">
                        {activeScenario.subtitle}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-border/70 bg-muted/30 p-4">
                      <p className="text-sm leading-7 text-foreground">
                        {activeExercise.prompt}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-border/70 bg-background/45 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-medium uppercase tracking-[0.22em] text-muted-foreground">
                            Hint
                          </p>
                          <p className="mt-1 text-sm text-muted-foreground">
                            Reveal a nudge only when you need one.
                          </p>
                        </div>

                        <Button
                          size="sm"
                          variant={isHintRevealed ? "secondary" : "outline"}
                          onClick={() => {
                            setRevealedHints((currentHints) => ({
                              ...currentHints,
                              [activeExercise.id]: !isHintRevealed,
                            }));
                          }}
                        >
                          {isHintRevealed ? "Hide hint" : "Show hint"}
                        </Button>
                      </div>

                      {isHintRevealed ? (
                        <div className="mt-4 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
                          <p className="text-sm leading-7 text-muted-foreground">
                            {activeExercise.hint}
                          </p>
                        </div>
                      ) : null}
                    </div>

                    <div className="grid gap-3 rounded-2xl border border-border/70 bg-background/45 p-4 sm:grid-cols-2">
                      <div>
                        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                          Expected columns
                        </p>
                        <p className="mt-2 text-sm font-medium">
                          {activeExercise.expectedColumns.length > 0
                            ? activeExercise.expectedColumns.join(", ")
                            : "Match the reference query"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                          Row order
                        </p>
                        <p className="mt-2 text-sm font-medium">
                          {activeExercise.orderSensitive
                            ? "Must match exactly"
                            : "Order ignored unless required"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="schema" className="mt-0 min-h-0 flex-1">
              <ScrollArea className="h-[60vh] xl:h-full">
                <div className="space-y-4 px-5 py-5">
                  {activeScenario.tables.map((table) => {
                    const preview = activePreviews[table.name];

                    return (
                      <div
                        key={table.name}
                        className="rounded-2xl border border-border/70 bg-background/45 p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <Database className="size-4 text-primary" />
                              <h3 className="font-semibold">{table.name}</h3>
                            </div>
                            <p className="text-sm leading-6 text-muted-foreground">
                              {table.description}
                            </p>
                          </div>
                          <Badge variant="outline">
                            {table.columns.length} columns
                          </Badge>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-2">
                          {table.columns.map((column) => (
                            <Badge
                              key={`${table.name}-${column.name}`}
                              variant="outline"
                            >
                              {column.name} ({column.type})
                            </Badge>
                          ))}
                        </div>

                        <div className="mt-4 overflow-hidden rounded-xl border border-border/70 bg-background/85">
                          {preview?.error ? (
                            <div className="px-4 py-4 text-sm text-red-700 dark:text-red-300">
                              Preview unavailable: {preview.error}
                            </div>
                          ) : (
                            <ScrollArea className="max-h-48">
                              <Table>
                                <TableHeader>
                                  <TableRow className="hover:bg-transparent">
                                    {preview?.columns.map((column) => (
                                      <TableHead key={`${table.name}-${column}`}>
                                        {column}
                                      </TableHead>
                                    ))}
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {preview?.rows.length ? (
                                    preview.rows.map((row, rowIndex) => (
                                      <TableRow key={`${table.name}-${rowIndex}`}>
                                        {row.map((cell, cellIndex) => (
                                          <TableCell
                                            key={`${rowIndex}-${cellIndex}`}
                                            className="font-mono text-[12px]"
                                          >
                                            {cell === null ? "NULL" : String(cell)}
                                          </TableCell>
                                        ))}
                                      </TableRow>
                                    ))
                                  ) : (
                                    <TableRow>
                                      <TableCell
                                        className="py-6 text-center text-muted-foreground"
                                        colSpan={Math.max(
                                          preview?.columns.length ?? 0,
                                          1
                                        )}
                                      >
                                        No preview rows available.
                                      </TableCell>
                                    </TableRow>
                                  )}
                                </TableBody>
                              </Table>
                            </ScrollArea>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="history" className="mt-0 min-h-0 flex-1">
              <ScrollArea className="h-[60vh] xl:h-full">
                <div className="space-y-3 px-5 py-5">
                  {activeWorkspace.history.length > 0 ? (
                    activeWorkspace.history.map((query, index) => (
                      <button
                        key={`${index}-${query}`}
                        className="w-full rounded-2xl border border-border/70 bg-background/45 p-4 text-left transition hover:bg-accent/45"
                        type="button"
                        onClick={() => {
                          updateWorkspace(activeScenarioId, (workspace) => ({
                            ...workspace,
                            queryDraft: query,
                          }));
                        }}
                      >
                        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                          Query {index + 1}
                        </p>
                        <p className="mt-2 line-clamp-4 font-mono text-xs leading-6 text-foreground">
                          {query}
                        </p>
                      </button>
                    ))
                  ) : (
                    <div className="rounded-2xl border border-dashed border-border px-4 py-10 text-center text-sm leading-7 text-muted-foreground">
                      No saved queries yet for this schema.
                    </div>
                  )}
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>
        </section>

        <section className="grid gap-3 xl:grid-rows-[minmax(0,1fr)_minmax(360px,1fr)] xl:h-[calc(100vh-8.7rem)]">
          <div className="overflow-hidden rounded-[22px] border border-border/70 bg-card/94 shadow-sm">
            <div className="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <TerminalSquare className="size-4 text-primary" />
                  Code
                </div>
                <p className="text-xs text-muted-foreground">
                  SQL editor • Ctrl/Cmd + Enter to run
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Badge variant="outline">{queryLineCount} lines</Badge>
                <Button disabled={isRunning} onClick={handleRunQuery}>
                  <Play className="size-4" />
                  {isRunning ? "Running..." : "Run Query"}
                </Button>
              </div>
            </div>

            <div className="grid h-[420px] grid-cols-[48px_minmax(0,1fr)] bg-background/80 xl:h-full">
              <div className="overflow-hidden border-r border-border/70 bg-muted/35 px-2 py-4">
                <div className="font-mono text-xs leading-6 text-muted-foreground">
                  {Array.from({ length: queryLineCount }, (_, index) => (
                    <div key={index} className="text-right">
                      {index + 1}
                    </div>
                  ))}
                </div>
              </div>

              <Textarea
                className="h-full min-h-0 resize-none rounded-none border-0 bg-transparent px-4 py-4 font-mono text-[13px] leading-6 text-foreground shadow-none focus-visible:ring-0"
                spellCheck={false}
                value={activeWorkspace.queryDraft}
                onChange={(event) => {
                  updateWorkspace(activeScenarioId, (workspace) => ({
                    ...workspace,
                    queryDraft: event.target.value,
                  }));
                }}
                onKeyDown={(event) => {
                  if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                    event.preventDefault();
                    handleRunQuery();
                  }
                }}
              />
            </div>
          </div>

          <div className="overflow-hidden rounded-[22px] border border-border/70 bg-card/94 shadow-sm">
            <div className="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <Sparkles className="size-4 text-primary" />
                  Output
                </div>
                <p className="text-xs text-muted-foreground">
                  {activeResult
                    ? `${formatDuration(activeResult.durationMs)} · ${activeResult.rowCount} rows`
                    : "Run a query to see results"}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {activeResult?.extraResultSets ? (
                  <Badge variant="secondary">
                    +{activeResult.extraResultSets} more result sets
                  </Badge>
                ) : null}
                {activeResult?.exerciseStatus ? (
                  <Badge
                    variant={
                      activeResult.exerciseStatus.outcome === "passed"
                        ? "success"
                        : "warning"
                    }
                  >
                    {activeResult.exerciseStatus.outcome === "passed"
                      ? "Passed"
                      : "Needs work"}
                  </Badge>
                ) : null}
              </div>
            </div>

            <div className="h-[360px] xl:h-full">
              {!activeResult ? (
                <div className="flex h-full items-center justify-center px-5 text-sm leading-7 text-muted-foreground">
                  Run a query to populate this panel with rows, mutation counts,
                  or SQL errors.
                </div>
              ) : (
                <div className="flex h-full flex-col">
                  <div
                    className={cn(
                      "border-b border-border/70 px-4 py-3",
                      getResultTone(activeResult)
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={cn(
                          "mt-0.5 rounded-full p-1.5",
                          activeResult.kind === "error"
                            ? "bg-red-500/12 text-red-600 dark:text-red-300"
                            : "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                        )}
                      >
                        {activeResult.kind === "error" ? (
                          <CircleAlert className="size-4" />
                        ) : (
                          <CheckCircle2 className="size-4" />
                        )}
                      </div>

                      <div className="min-w-0 space-y-1">
                        <p className="text-sm font-medium">{activeResult.message}</p>
                        {activeResult.kind === "error" ? (
                          <p className="font-mono text-xs text-red-700 dark:text-red-300">
                            {activeResult.error}
                          </p>
                        ) : null}
                        {activeResult.exerciseStatus ? (
                          <p className="text-xs text-muted-foreground">
                            {activeResult.exerciseStatus.message}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="min-h-0 flex-1">
                    {activeResult.kind === "select" ? (
                      <ScrollArea className="h-full">
                        <Table>
                          <TableHeader>
                            <TableRow className="hover:bg-transparent">
                              {activeResult.columns.map((column) => (
                                <TableHead key={column}>{column}</TableHead>
                              ))}
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {activeResult.rows.length > 0 ? (
                              activeResult.rows.map((row, rowIndex) => (
                                <TableRow key={`${rowIndex}-${row.join("|")}`}>
                                  {row.map((cell, cellIndex) => (
                                    <TableCell
                                      key={`${rowIndex}-${cellIndex}`}
                                      className="font-mono text-[12px]"
                                    >
                                      {cell === null ? (
                                        <span className="text-muted-foreground">
                                          NULL
                                        </span>
                                      ) : (
                                        String(cell)
                                      )}
                                    </TableCell>
                                  ))}
                                </TableRow>
                              ))
                            ) : (
                              <TableRow>
                                <TableCell
                                  className="py-8 text-center text-muted-foreground"
                                  colSpan={Math.max(activeResult.columns.length, 1)}
                                >
                                  This query returned zero rows.
                                </TableCell>
                              </TableRow>
                            )}
                          </TableBody>
                        </Table>
                      </ScrollArea>
                    ) : (
                      <div className="flex h-full items-center justify-center px-5 text-sm text-muted-foreground">
                        Mutation query completed. No row table to display.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
