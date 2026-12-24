import type { DataTableSort } from "../../data-table.ts";
import { matchesFilters } from "../../filter.ts";
import type {
  CellEdit,
  EditResult,
  GridGroup,
  GridOrder,
  GridPage,
  GridQuery,
  GridRow,
  RowSource,
} from "./source.ts";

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

interface Found {
  ids: readonly string[];
  groups?: readonly GridGroup[];
}

const orderKeys = ["filters", "sorts", "groupBy", "collapsedGroups"] as const;

const text = new Intl.Collator(undefined, { numeric: true });

const isMissing = (value: unknown) => value === undefined || value === null || value === "";

const compare = (a: unknown, b: unknown) =>
  (typeof a === "number" && typeof b === "number") || (a instanceof Date && b instanceof Date)
    ? Number(a) - Number(b)
    : text.compare(String(a), String(b));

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

  const groupsBy =
    (key: string) =>
    ({ data }: GridRow<T>) =>
      String(getValue(data, key) ?? "");

  const matching = ({ data }: GridRow<T>, filters: GridOrder["filters"]) =>
    matchesFilters((key) => getValue(data, key), filters);

  const find = ({ filters, sorts, groupBy, collapsedGroups = [] }: GridOrder): Found => {
    const found = [...rows.values()].filter((row) => matching(row, filters));
    const sorted = sorts.length === 0 ? found : found.toSorted(bySorts(sorts));
    if (!groupBy) return { ids: sorted.map(({ id }) => id) };
    const collapsed = new Set(collapsedGroups);
    const groupOf = groupsBy(groupBy);
    const members = new Map(found.map((row): [string, GridRow<T>[]] => [groupOf(row), []]));
    for (const row of sorted) members.get(groupOf(row))!.push(row);
    return {
      ids: [...members].flatMap(([key, group]) =>
        collapsed.has(key) ? [] : group.map(({ id }) => id),
      ),
      groups: [...members].map(([key, group]) => ({
        key,
        value: getValue(group[0]!.data, groupBy),
        count: group.length,
      })),
    };
  };

  let last: { order: GridOrder; found: Found } | undefined;
  const findOnce = (order: GridOrder) => {
    if (!last || orderKeys.some((key) => last!.order[key] !== order[key]))
      last = { order, found: find(order) };
    return last.found;
  };

  return {
    query: ({ offset, limit, ...order }) => {
      const { ids, groups } = findOnce(order);
      return {
        rows: ids.slice(offset, offset + limit).map((id) => rows.get(id)!),
        total: ids.length,
        ...(groups && { groups }),
      };
    },
    get: (ids) => ids.flatMap((id) => rows.get(id) ?? []),
    locate: (wanted, order) => {
      const asked = new Set(wanted);
      const places = new Map<string, number>();
      for (const [index, id] of findOnce(order).ids.entries())
        if (asked.has(id)) places.set(id, index);
      return wanted.map((id) => {
        const index = places.get(id);
        if (index !== undefined) return { index };
        const row = rows.get(id);
        return row && order.groupBy && matching(row, order.filters)
          ? { closedIn: [groupsBy(order.groupBy)(row)] }
          : null;
      });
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
