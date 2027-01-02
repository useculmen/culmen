import type { DataTableSort } from "../../data-table.ts";
import { matchesFilters } from "../../filter.ts";
import type {
  CellEdit,
  EditResult,
  GridGroup,
  GridOrder,
  GridRow,
  RowLocation,
  RowSource,
} from "../grid/source.ts";
import type { PivotSource } from "../pivot/source.ts";
import {
  isCoded,
  makeRoom,
  newColumn,
  readValue,
  writeValue,
  writeValues,
  type Column,
  type ColumnType,
  type ColumnValues,
} from "./columns.ts";
import { groupRows } from "./group.ts";
import { matchingRows } from "./matching.ts";
import { pivotCells } from "./pivot.ts";
import { sortRows } from "./radix.ts";
import { sortKeyOf } from "./sort-key.ts";

export interface ColumnarTableOptions<T extends object> {
  columns: Readonly<Record<keyof T & string, ColumnType>>;
  rowId?: keyof T & string;
  validate?: (edit: CellEdit, row: T) => string | undefined;
}

export interface ColumnarTable<T extends object> {
  rows: Required<RowSource<T>>;
  pivot: Required<PivotSource>;
  size: () => number;
  add: (rows: readonly T[]) => void;
  addColumns: (columns: Readonly<Record<keyof T & string, ColumnValues>>) => void;
}

interface Found {
  rows: Uint32Array;
  groups?: readonly GridGroup[];
}

const rowsInPart = 2 ** 23;

const lengthOf = (values: ColumnValues | undefined) =>
  values && (isCoded(values) ? values.codes.length : values.length);

const noRow = 2 ** 32 - 1;

const turn = () => new Promise<void>((resolve) => setTimeout(resolve));

const nameOfGroup = (value: unknown) => String(value ?? "");

const keepLast = <V>() => {
  let last: { key: string; value: V } | undefined;
  return {
    get: (key: string, make: () => V): V => {
      if (last?.key !== key) {
        last = undefined;
        last = { key, value: make() };
      }
      return last.value;
    },
    clear: () => {
      last = undefined;
    },
  };
};

const keyOf = ({ filters, sorts, groupBy, collapsedGroups }: GridOrder) =>
  JSON.stringify([filters, sorts, groupBy ?? null, collapsedGroups ?? []]);

const whenAsked = async <A>(signal: AbortSignal, answer: () => A): Promise<A> => {
  await turn();
  signal.throwIfAborted();
  return answer();
};

export function createColumnarTable<T extends object>({
  columns: types,
  rowId,
  validate,
}: ColumnarTableOptions<T>): ColumnarTable<T> {
  const columns = new Map<string, Column>(
    Object.entries<ColumnType>(types).map(([key, type]) => [key, newColumn(type)]),
  );
  const listeners = new Set<(ids: readonly string[]) => void>();
  const versions = new Map<number, number>();
  const matched = keepLast<Uint32Array>();
  const sorted = keepLast<Uint32Array>();
  const found = keepLast<Found>();
  let size = 0;
  let foundKey = "";
  let isEdited = false;
  let findRow: ((id: string) => number | undefined) | undefined;

  const idColumn = rowId === undefined ? undefined : columns.get(rowId);

  const idOf = (row: number) => String(idColumn ? readValue(idColumn, row) : row);

  const indexIds = (): ((id: string) => number | undefined) => {
    if (!idColumn)
      return (id) => {
        const row = Number(id);
        return Number.isInteger(row) && row >= 0 && row < size && String(row) === id
          ? row
          : undefined;
      };
    if (idColumn.type === "text") {
      const { codes, entries } = idColumn;
      const parts = Array.from({ length: Math.ceil(size / rowsInPart) }, (_, part) => {
        const rows = new Map<string, number>();
        const end = Math.min(size, (part + 1) * rowsInPart);
        for (let row = part * rowsInPart; row < end; row += 1)
          rows.set(String(entries[codes[row]!]), row);
        return rows;
      });
      return (id) => parts.find((rows) => rows.has(id))?.get(id);
    }
    const { values } = idColumn;
    const all = matchingRows(columns, [], size);
    const isInOrder = all.every((row) => row === 0 || values[row - 1]! < values[row]!);
    const order = isInOrder ? all : sortRows(all, [sortKeyOf(idColumn, false, all)]);
    return (id) => {
      const wanted = Number(id);
      let low = 0;
      let high = size;
      while (low < high) {
        const middle = (low + high) >>> 1;
        if (values[order[middle]!]! < wanted) low = middle + 1;
        else high = middle;
      }
      const row = order[low];
      return row !== undefined && idOf(row) === id ? row : undefined;
    };
  };

  const rowOf = (id: string) => {
    findRow ??= indexIds();
    return findRow(id);
  };

  const readRow = (row: number): T =>
    Object.fromEntries([...columns].map(([key, column]) => [key, readValue(column, row)])) as T;

  const gridRow = (row: number): GridRow<T> => ({
    id: idOf(row),
    version: String(versions.get(row) ?? 0),
    data: readRow(row),
  });

  const forget = () => {
    for (const kept of [matched, sorted, found]) kept.clear();
    isEdited = false;
  };

  const sort = (rows: Uint32Array, sorts: readonly DataTableSort[]) =>
    sortRows(
      rows,
      sorts.flatMap(({ key, direction }) => {
        const column = columns.get(key);
        return column ? sortKeyOf(column, direction === "descending", rows) : [];
      }),
    );

  const reordered = (ids: Uint32Array, rows: Uint32Array, inOrder: Uint32Array) => {
    const idOfRow = new Uint32Array(size);
    for (let at = 0; at < rows.length; at += 1) idOfRow[rows[at]!] = ids[at]!;
    const next = new Uint32Array(rows.length);
    for (let at = 0; at < rows.length; at += 1) next[at] = idOfRow[inOrder[at]!]!;
    return next;
  };

  const group = (
    { groupBy, collapsedGroups = [] }: GridOrder,
    rows: Uint32Array,
    inOrder: Uint32Array,
  ): Found => {
    if (!groupBy) return { rows: inOrder };
    const column = columns.get(groupBy);
    const { ids, values: keys } = groupRows(column, rows, nameOfGroup);
    const places = inOrder === rows ? ids : reordered(ids, rows, inOrder);
    const counts = new Uint32Array(keys.length);
    for (let at = 0; at < ids.length; at += 1) counts[ids[at]!]! += 1;
    const collapsed = new Set(collapsedGroups);
    const starts = new Float64Array(keys.length);
    let shown = 0;
    for (const [place, key] of keys.entries()) {
      starts[place] = collapsed.has(key) ? -1 : shown;
      if (!collapsed.has(key)) shown += counts[place]!;
    }
    const heads = new Uint32Array(keys.length).fill(noRow);
    const grouped = new Uint32Array(shown);
    for (let at = 0; at < places.length; at += 1) {
      const place = places[at]!;
      const row = inOrder[at]!;
      if (heads[place] === noRow) heads[place] = row;
      const to = starts[place]!;
      if (to < 0) continue;
      grouped[to] = row;
      starts[place] = to + 1;
    }
    return {
      rows: grouped,
      groups: keys.map((key, place) => ({
        key,
        value: readValue(column, heads[place]!),
        count: counts[place]!,
      })),
    };
  };

  const find = (order: GridOrder, key: string): Found => {
    if (key !== foundKey && isEdited) forget();
    foundKey = key;
    return found.get(key, () => {
      const { filters, sorts } = order;
      const rows = matched.get(JSON.stringify(filters), () => matchingRows(columns, filters, size));
      const inOrder = sorted.get(JSON.stringify([filters, sorts]), () => sort(rows, sorts));
      return group(order, rows, inOrder);
    });
  };

  const tell = (ids: readonly string[]) => {
    for (const listener of listeners) listener(ids);
  };

  const findSoon = (order: GridOrder, signal: AbortSignal): Found | Promise<Found> => {
    const key = keyOf(order);
    return key === foundKey ? find(order, key) : whenAsked(signal, () => find(order, key));
  };

  const after = <A>(settled: Found | Promise<Found>, next: (answer: Found) => A) =>
    settled instanceof Promise ? settled.then(next) : next(settled);

  const makeRoomFor = (count: number) => {
    for (const column of columns.values()) makeRoom(column, size + count);
  };

  const finishAdding = (count: number) => {
    size += count;
    foundKey = "";
    findRow = undefined;
    forget();
    tell([]);
  };

  const saveEdit = (
    edit: CellEdit,
    known: ReadonlyMap<string, string>,
    saved: Set<number>,
  ): EditResult => {
    const { rowId: id, key, value, version } = edit;
    const row = rowOf(id);
    const column = columns.get(key);
    if (row === undefined) return { status: "rejected", message: "This row no longer exists." };
    if (!column) return { status: "rejected", message: `There is no column "${key}".` };
    if (key === rowId) return { status: "rejected", message: "The id of a row cannot change." };
    const now = String(versions.get(row) ?? 0);
    if (version !== known.get(id))
      return { status: "conflict", current: readValue(column, row), version: now };
    const message = validate?.(edit, readRow(row));
    if (message !== undefined) return { status: "rejected", message };
    try {
      writeValue(column, row, value);
    } catch (cause) {
      return { status: "rejected", message: (cause as Error).message };
    }
    if (!saved.has(row)) versions.set(row, Number(now) + 1);
    saved.add(row);
    return { status: "saved", version: String(versions.get(row)) };
  };

  return {
    size: () => size,
    add: (rows) => {
      makeRoomFor(rows.length);
      for (const [key, column] of columns)
        for (let at = 0; at < rows.length; at += 1)
          writeValue(column, size + at, (rows[at] as Record<string, unknown>)[key]);
      finishAdding(rows.length);
    },
    addColumns: (given) => {
      const values = new Map<string, ColumnValues>(Object.entries<ColumnValues>(given));
      const lengths = [...columns.keys()].map((key) => lengthOf(values.get(key)));
      const [count] = lengths;
      if (count === undefined || lengths.some((length) => length !== count))
        throw new TypeError(
          "addColumns needs every column, and all of them as long as each other.",
        );
      makeRoomFor(count);
      for (const [key, column] of columns) writeValues(column, size, values.get(key)!);
      finishAdding(count);
    },
    rows: {
      query: ({ offset, limit, ...order }, signal) =>
        after(findSoon(order, signal), ({ rows, groups }) => ({
          rows: Array.from(rows.subarray(offset, offset + limit), gridRow),
          total: rows.length,
          ...(groups && { groups }),
        })),
      get: (ids) =>
        ids.flatMap((id) => {
          const row = rowOf(id);
          return row === undefined ? [] : gridRow(row);
        }),
      locate: (ids, order, signal) =>
        after(findSoon(order, signal), ({ rows }) => {
          const places = new Map<number, number>();
          const asked = new Set(ids.map(rowOf));
          for (let at = 0; at < rows.length && places.size < asked.size; at += 1)
            if (asked.has(rows[at])) places.set(rows[at]!, at);
          return ids.map((id): RowLocation => {
            const row = rowOf(id);
            if (row === undefined) return null;
            const index = places.get(row);
            if (index !== undefined) return { index };
            const valueOf = (key: string) => readValue(columns.get(key), row);
            return order.groupBy && matchesFilters(valueOf, order.filters)
              ? { closedIn: [nameOfGroup(valueOf(order.groupBy))] }
              : null;
          });
        }),
      subscribe: (listener) => {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
      commit: async (edits) => {
        const known = new Map(
          edits.map(({ rowId: id }) => [id, String(versions.get(rowOf(id) ?? -1) ?? 0)]),
        );
        const saved = new Set<number>();
        const results = edits.map((edit) => saveEdit(edit, known, saved));
        if (saved.size > 0) {
          isEdited = true;
          tell([...saved].map(idOf));
        }
        return results;
      },
    },
    pivot: {
      query: (query, signal) => whenAsked(signal, () => pivotCells(columns, query, size)),
      subscribe: (onChange) => {
        listeners.add(onChange);
        return () => {
          listeners.delete(onChange);
        };
      },
    },
  };
}
