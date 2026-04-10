export type ScenarioId = "store" | "company" | "library";

export type PrimitiveCell = number | string | null;

export interface TableColumn {
  name: string;
  type: string;
}

export interface TableDefinition {
  name: string;
  description: string;
  columns: TableColumn[];
  previewSql: string;
}

export interface ExerciseDefinition {
  id: string;
  title: string;
  prompt: string;
  hint: string;
  checkerSql: string;
  expectedColumns: string[];
  orderSensitive?: boolean;
}

export interface LabScenario {
  id: ScenarioId;
  title: string;
  subtitle: string;
  description: string;
  focus: string[];
  seedSql: string;
  starterQuery: string;
  tables: TableDefinition[];
  exercises: ExerciseDefinition[];
}

export interface PersistedWorkspace {
  scenarioId: ScenarioId;
  serializedDatabase: string;
  queryDraft: string;
  history: string[];
  completedExerciseIds: string[];
  selectedExerciseId: string;
}

export interface ExerciseRunStatus {
  exerciseId: string;
  outcome: "failed" | "passed" | "skipped";
  message: string;
}

interface QueryExecutionBase {
  durationMs: number;
  exerciseStatus: ExerciseRunStatus | null;
  extraResultSets: number;
  message: string;
}

export interface SelectExecutionResult extends QueryExecutionBase {
  kind: "select";
  columns: string[];
  rowCount: number;
  rows: PrimitiveCell[][];
}

export interface MutationExecutionResult extends QueryExecutionBase {
  kind: "mutation";
  columns: [];
  rowCount: number;
  rows: [];
}

export interface ErrorExecutionResult extends QueryExecutionBase {
  kind: "error";
  columns: [];
  error: string;
  rowCount: 0;
  rows: [];
}

export type QueryExecutionResult =
  | ErrorExecutionResult
  | MutationExecutionResult
  | SelectExecutionResult;

export interface TablePreview {
  columns: string[];
  error?: string;
  rows: PrimitiveCell[][];
}
