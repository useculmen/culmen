import type { DataTableSort } from "../../data-table.ts";
import { matchesFilters } from "../../filter.ts";
import type { CellEdit, EditResult, GridRow, RowSource } from "./source.ts";

export interface MemoryRowsOptions<T extends object> {
  rows: readonly T[];
  getRowId: (row: T) => string;
  getValue?: (row: T, key: string) => unknown;
  setValue?: (row: T, key: string, value: unknown) => T;
  validate?: (edit: CellEdit, row: T) => string | undefined;
}

const text = new Intl.Collator(undefined, { numeric: true });

const isMissing = (value: unknown) => value === undefined || value === null || value === "";

const compare = (a: unknown, b: unknown) =>
  (typeof a === "number" && typeof b === "number") || (a instanceof Date && b instanceof Date)
    ? Number(a) - Number(b)
    : text.compare(String(a), String(b));

export function createMemoryRows<T extends object>(
  options: MemoryRowsOptions<T>,
): Required<RowSource<T>> {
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

  const bySorts = (sorts: readonly DataTableSort[]) => (a: GridRow<T>, b: GridRow<T>) => {
    for (const { key, direction } of sorts) {
      const left = getValue(a.data, key);
      const right = getValue(b.data, key);
      const missing = Number(isMissing(left)) - Number(isMissing(right));
      if (missing !== 0) return missing;
      const order = isMissing(left) ? 0 : compare(left, right);
      if (order !== 0) return direction === "descending" ? -order : order;
    }
    return 0;
  };

  return {
    query: ({ filters, sorts, offset, limit, groupBy, collapsedGroups = [] }) => {
      const found = [...rows.values()].filter(({ data }) =>
        matchesFilters((key) => getValue(data, key), filters),
      );
      const sorted = sorts.length === 0 ? found : found.toSorted(bySorts(sorts));
      if (!groupBy) return { rows: sorted.slice(offset, offset + limit), total: found.length };
      const collapsed = new Set(collapsedGroups);
      const groupOf = ({ data }: GridRow<T>) => String(getValue(data, groupBy) ?? "");
      const members = new Map(found.map((row): [string, GridRow<T>[]] => [groupOf(row), []]));
      for (const row of sorted) members.get(groupOf(row))!.push(row);
      const shown = [...members].flatMap(([key, group]) => (collapsed.has(key) ? [] : group));
      return {
        rows: shown.slice(offset, offset + limit),
        total: shown.length,
        groups: [...members].map(([key, group]) => ({
          key,
          value: getValue(group[0]!.data, groupBy),
          count: group.length,
        })),
      };
    },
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
