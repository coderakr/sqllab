declare module "sql.js" {
  export type SqlValue = bigint | number | string | null | Uint8Array;

  export interface QueryExecResult {
    columns: string[];
    values: SqlValue[][];
  }

  export interface Database {
    exec(
      sql: string,
      params?: unknown,
      config?: {
        useBigInt?: boolean;
      }
    ): QueryExecResult[];
    export(): Uint8Array;
    getRowsModified(): number;
    close(): void;
  }

  export interface SqlJsStatic {
    Database: new (
      data?: ArrayLike<number> | number[] | Uint8Array
    ) => Database;
  }

  export interface SqlJsConfig {
    locateFile?: (file: string) => string;
  }

  export default function initSqlJs(
    config?: SqlJsConfig
  ): Promise<SqlJsStatic>;
}
