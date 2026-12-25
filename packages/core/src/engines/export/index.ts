import type { DataTableSort } from "../../data-table.ts";
import type { FilterRule } from "../../filter.ts";

export { dataTableExport, type DataTableExportOptions, type ExportRowsOf } from "./table.ts";
export { exportValueOf, guardFormula, type ExportSource } from "./values.ts";

export type ExportFormat = "csv" | "xlsx";

export type ExportValue = string | number | boolean | Date | null;

export interface ExportColumn {
  key: string;
  header: string;
  type?: "date";
  align?: "start" | "end";
  width?: number;
}

export interface ExportRow {
  cells: readonly ExportValue[];
  level?: number;
  kind?: "group" | "total";
}

export interface ExportTable {
  name: string;
  columns: readonly ExportColumn[];
  total: number | null;
  pages: (signal: AbortSignal) => AsyncIterable<readonly ExportRow[]>;
}

export interface ExportRequest {
  format: ExportFormat;
  rows: "all" | "selected";
  name: string;
  columns: readonly string[];
  sorts: readonly DataTableSort[];
  filters: readonly FilterRule[];
  groupBy: string | null;
  selection: readonly string[];
}

export type ExportResult =
  | { status: "done"; file: Blob; fileName: string; rows: number; cutCells: number }
  | { status: "canceled" }
  | { status: "failed"; reason: "too-many"; rows: number; limit: number }
  | { status: "failed"; reason: "read"; cause: unknown };

export interface ExportOptions {
  format: ExportFormat;
  limit?: number;
  signal?: AbortSignal;
  onProgress?: (done: number, total: number | null) => void;
}

export interface ExportRun {
  status: "idle" | "running" | "done" | "failed" | "canceled";
  done: number;
  total: number | null;
  result?: ExportResult;
}

export interface ExportWriter {
  write: (rows: readonly ExportRow[]) => Promise<void>;
  finish: () => Promise<{ file: Blob; cutCells: number }>;
}

const defaultLimit = 100_000;

const mostSheetRows = 1_048_575;

const sliceSize = 200;

const longestTurn = 8;

const createWriter = async (format: ExportFormat, table: ExportTable): Promise<ExportWriter> => {
  if (format === "csv") {
    const { createCsvWriter } = await import("./csv.ts");
    return createCsvWriter(table);
  }
  const { createXlsxWriter } = await import("./xlsx.ts");
  return createXlsxWriter(table);
};

const nextTask = () =>
  new Promise<void>((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.addEventListener("message", () => {
      port1.close();
      resolve();
    });
    port1.start();
    port2.postMessage(null);
  });

const fileNameOf = (name: string, format: ExportFormat) => {
  const cleaned = name
    .replaceAll(/[\s\p{Cc}\\/:*?"<>|]+/gu, " ")
    .replaceAll(/^[\s.]+|[\s.]+$/g, "");
  return `${cleaned || "export"}.${format}`;
};

export const writeExport = async (
  table: ExportTable,
  {
    format,
    limit = defaultLimit,
    signal = new AbortController().signal,
    onProgress,
  }: ExportOptions,
): Promise<ExportResult> => {
  const most = format === "xlsx" ? Math.min(limit, mostSheetRows) : limit;
  const tooMany = (rows: number): ExportResult => ({
    status: "failed",
    reason: "too-many",
    rows,
    limit: most,
  });
  if (table.total !== null && table.total > most) return tooMany(table.total);
  try {
    signal.throwIfAborted();
    const writer = await createWriter(format, table);
    let done = 0;
    for await (const page of table.pages(signal)) {
      signal.throwIfAborted();
      done += page.filter(({ kind }) => kind === undefined).length;
      const rows = Math.max(done, table.total ?? 0);
      if (rows > most) return tooMany(rows);
      let turn = performance.now();
      for (let from = 0; from < page.length; from += sliceSize) {
        await writer.write(page.slice(from, from + sliceSize));
        if (performance.now() - turn < longestTurn) continue;
        await nextTask();
        signal.throwIfAborted();
        turn = performance.now();
      }
      onProgress?.(done, table.total);
      await nextTask();
    }
    signal.throwIfAborted();
    const { file, cutCells } = await writer.finish();
    signal.throwIfAborted();
    return { status: "done", file, fileName: fileNameOf(table.name, format), rows: done, cutCells };
  } catch (cause) {
    return signal.aborted ? { status: "canceled" } : { status: "failed", reason: "read", cause };
  }
};

const revokeAfter = 40_000;

export const saveFile = (file: Blob, fileName: string): void => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), revokeAfter);
};

export const createExportRun = (onChange: (run: ExportRun) => void) => {
  let run: ExportRun = { status: "idle", done: 0, total: null };
  let running: AbortController | undefined;

  const change = (next: ExportRun) => {
    run = next;
    onChange(run);
  };

  const cancel = () => {
    if (!running) return;
    running.abort();
    running = undefined;
    change({ ...run, status: "canceled", result: { status: "canceled" } });
  };

  const start = (table: ExportTable, options: Pick<ExportOptions, "format" | "limit">) => {
    running?.abort();
    const mine = new AbortController();
    running = mine;
    change({ status: "running", done: 0, total: table.total });
    void writeExport(table, {
      ...options,
      signal: mine.signal,
      onProgress: (done, total) => {
        if (running === mine) change({ ...run, done, total });
      },
    }).then((result) => {
      if (running !== mine) return;
      running = undefined;
      change({ ...run, status: result.status, result });
    });
  };

  return { state: (): ExportRun => run, start, cancel };
};
