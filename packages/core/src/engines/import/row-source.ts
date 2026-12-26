import { matchesFilters } from "../../filter.ts";
import { keepEqual } from "../../keep-equal.ts";
import type { CellEdit, EditResult, GridRow, RowSource } from "../grid/source.ts";
import type { Draft } from "./draft.ts";
import { createPace } from "./pace.ts";

export interface ImportRow {
  readonly number: number;
  readonly cells: Readonly<Record<string, string>>;
  readonly problems: Readonly<Record<string, string>>;
  readonly problem: string;
  readonly isSkipped: boolean;
}

export const importRowKeys = {
  number: "$row",
  problem: "$problem",
  skipped: "$skipped",
} as const;

export interface RowSourceAccess {
  draft: () => Draft | undefined;
  describe: (row: number) => Pick<ImportRow, "problems" | "problem">;
  write: (row: number, field: string, text: string) => boolean;
  skip: (row: number, isSkipped: boolean) => boolean;
  listeners: Set<(ids: readonly string[]) => void>;
}

const rejected: EditResult = { status: "rejected", message: "This cell cannot be changed now." };

const cellsOf = (from: Draft, row: number) =>
  Object.fromEntries(
    from
      .matches()
      .flatMap(({ field }) =>
        field === undefined ? [] : [[field, from.text(row, field)] as const],
      ),
  );
const mostKept = 1000;

const indexOf = (from: Draft, id: string) => from.indexOf(Number(id));

export const createRowSource = ({
  draft,
  describe,
  write,
  skip,
  listeners,
}: RowSourceAccess): RowSource<ImportRow> => {
  const kept = new Map<number, GridRow<ImportRow>>();
  let listed: ReadonlySet<number> | undefined;
  const rowOf = (from: Draft, row: number): GridRow<ImportRow> => {
    const next = keepEqual(kept.get(row), {
      id: String(from.table.numbers[row]),
      version: String(from.versionOf(row)),
      data: {
        number: from.table.numbers[row]!,
        cells: cellsOf(from, row),
        ...describe(row),
        isSkipped: from.isSkipped(row),
      },
    });
    if (kept.size >= mostKept) kept.clear();
    kept.set(row, next);
    return next;
  };
  const isMissing = (id: string) => {
    const from = draft();
    const row = from ? indexOf(from, id) : -1;
    return row !== -1 && !listed!.has(row) && from!.isWrong(row);
  };
  const valueOf = (from: Draft, row: number) => (key: string) => {
    if (key === importRowKeys.number) return from.table.numbers[row];
    if (key === importRowKeys.problem) return describe(row).problem;
    return key === importRowKeys.skipped ? String(from.isSkipped(row)) : from.text(row, key);
  };
  return {
    query: ({ filters, offset, limit }, signal) => {
      const from = draft();
      if (!from) return { rows: [], total: 0 };
      const pageOf = (rows: readonly number[], total: number) => ({
        rows: rows.map((row) => rowOf(from, row)),
        total,
      });
      if (filters.length === 0) {
        listed = undefined;
        return pageOf(
          Array.from(
            { length: Math.max(Math.min(limit, from.count - offset), 0) },
            (_, at) => offset + at,
          ),
          from.count,
        );
      }
      const isOnlyWrong = filters.some(
        (rule) =>
          "operator" in rule && rule.key === importRowKeys.problem && rule.operator === "not-empty",
      );
      const search = async () => {
        const pace = createPace(signal);
        const found: number[] = [];
        for (const row of isOnlyWrong ? from.wrong() : Array(from.count).keys()) {
          if (matchesFilters(valueOf(from, row), filters)) found.push(row);
          if (pace.isDue()) await pace.rest();
        }
        listed = isOnlyWrong ? new Set(found) : undefined;
        return pageOf(found.slice(offset, offset + limit), found.length);
      };
      return search();
    },
    get: (ids) => {
      const from = draft();
      return from
        ? ids.flatMap((id) => {
            const row = indexOf(from, id);
            return row === -1 ? [] : [rowOf(from, row)];
          })
        : [];
    },
    subscribe: (listener) => {
      const own = (ids: readonly string[]) => listener(listed && ids.some(isMissing) ? [] : ids);
      listeners.add(own);
      return () => void listeners.delete(own);
    },
    commit: (edits: readonly CellEdit[]) =>
      Promise.resolve(
        edits.map(({ rowId, key, value, version }): EditResult => {
          const from = draft();
          const row = from ? indexOf(from, rowId) : -1;
          if (!from || row === -1) return rejected;
          if (String(from.versionOf(row)) !== version)
            return {
              status: "conflict",
              current: from.text(row, key),
              version: String(from.versionOf(row)),
            };
          const text = value === null || value === undefined ? "" : String(value);
          const isTaken =
            key === importRowKeys.skipped ? skip(row, text === "true") : write(row, key, text);
          return isTaken ? { status: "saved", version: String(from.versionOf(row)) } : rejected;
        }),
      ),
  };
};
