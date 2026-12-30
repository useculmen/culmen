import { queryRows } from "./query-rows.ts";
import type { CellEdit, EditResult, GridPage, GridQuery, GridRow, RowSource } from "./source.ts";

export interface MemoryRowsOptions<T extends object> {
  rows: readonly T[];
  getRowId: (row: T) => string;
  getValue?: (row: T, key: string) => unknown;
  setValue?: (row: T, key: string, value: unknown) => T;
  validate?: (edit: CellEdit, row: T) => string | undefined;
}

export interface MemoryRows<T extends object> extends Required<RowSource<T>> {
  query: (query: GridQuery, signal?: AbortSignal) => GridPage<T>;
  get: (ids: readonly string[], signal?: AbortSignal) => readonly GridRow<T>[];
}

export function createMemoryRows<T extends object>(options: MemoryRowsOptions<T>): MemoryRows<T> {
  const getValue =
    options.getValue ?? ((row: T, key: string) => (row as Record<string, unknown>)[key]);
  const setValue =
    options.setValue ?? ((row: T, key: string, value: unknown) => ({ ...row, [key]: value }));
  const rows = new Map<string, GridRow<T>>(
    options.rows.map((data) => {
      const id = options.getRowId(data);
      return [id, { id, version: "0", data }];
    }),
  );
  const listeners = new Set<(ids: readonly string[]) => void>();

  const { query, get, locate } = queryRows(rows, getValue);

  return {
    query,
    get,
    locate,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    commit: async (edits) => {
      const before = new Map(edits.map(({ rowId }) => [rowId, rows.get(rowId)?.version]));
      const staged = new Map<string, GridRow<T>>();
      const results = edits.map((edit): EditResult => {
        const row = staged.get(edit.rowId) ?? rows.get(edit.rowId);
        if (!row) return { status: "rejected", message: "This row no longer exists." };
        if (edit.version !== before.get(edit.rowId))
          return {
            status: "conflict",
            current: getValue(row.data, edit.key),
            version: row.version,
          };
        const message = options.validate?.(edit, row.data);
        if (message !== undefined) return { status: "rejected", message };
        const version = staged.has(row.id) ? row.version : String(Number(row.version) + 1);
        staged.set(row.id, { ...row, version, data: setValue(row.data, edit.key, edit.value) });
        return { status: "saved", version };
      });
      for (const [id, row] of staged) rows.set(id, row);
      if (staged.size > 0) for (const listener of listeners) listener([...staged.keys()]);
      return results;
    },
  };
}
