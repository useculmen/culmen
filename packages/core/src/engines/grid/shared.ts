import { keepEqual } from "../../keep-equal.ts";
import {
  changedFields,
  createPresence,
  namesOf,
  type RecordPatch,
  type SharedPeople,
  type SharedRecords,
} from "../together/index.ts";
import type { MemoryRowsOptions } from "./memory.ts";
import { queryRows } from "./query-rows.ts";
import { isSame } from "./same.ts";
import type { CellEdit, EditResult, GridRow, RowSource } from "./source.ts";

export interface GridPlace {
  row: string;
  column: string;
}

export type SharedRowsOptions<T extends object> = Pick<
  MemoryRowsOptions<T>,
  "getValue" | "setValue" | "validate"
>;

const keptVersions = 10_000;

const sameWriter = ({ by: a }: CellEdit, { by: b }: CellEdit) =>
  a?.kind === b?.kind && a?.id === b?.id;

const runsOfOneWriter = (edits: readonly CellEdit[]) => {
  const runs: CellEdit[][] = [];
  for (const edit of edits) {
    const run = runs.at(-1);
    if (run && sameWriter(run[0]!, edit)) run.push(edit);
    else runs.push([edit]);
  }
  return runs;
};

export function createSharedRows<T extends { id: string }>(
  shared: SharedRecords<T>,
  {
    getValue = (row, key) => (row as Record<string, unknown>)[key],
    setValue = (row, key, value) => ({ ...row, [key]: value }),
    validate,
  }: SharedRowsOptions<T> = {},
): Required<RowSource<T>> {
  const rows = new Map<string, GridRow<T>>();
  const places = new Map<string, number>();
  const past = new Map<string, T>();
  const queries = queryRows(rows, getValue);
  let seen: readonly T[] = [];
  let arrangement = 0;
  let versions = 0;

  const rowOf = (data: T) => {
    const last = rows.get(data.id);
    if (last?.data === data) return last;
    if (last) past.set(last.version, last.data);
    if (past.size > keptVersions) past.delete(past.keys().next().value!);
    return { id: data.id, version: String((versions += 1)), data };
  };

  const followChanged = (records: readonly T[], ids: readonly string[]) => {
    const isInPlace = ids.every((id) => records[places.get(id) ?? -1]?.id === id);
    if (records.length !== seen.length || !isInPlace) return false;
    for (const id of ids) rows.set(id, rowOf(records[places.get(id)!]!));
    return true;
  };

  const follow = (ids?: readonly string[]) => {
    const records = shared.records();
    if (records === seen) return;
    const isFollowed = ids !== undefined && followChanged(records, ids);
    const isArranged =
      isFollowed ||
      (seen.length === records.length && seen.every(({ id }, at) => id === records[at]!.id));
    seen = records;
    if (isFollowed) return;
    const next = records.map(rowOf);
    if (!isArranged) {
      rows.clear();
      places.clear();
      for (const [at, { id }] of next.entries()) places.set(id, at);
    }
    for (const row of next) rows.set(row.id, row);
    if (isArranged) return;
    queries.followRows();
    arrangement += 1;
  };

  const commitRun = (edits: readonly CellEdit[]) => {
    follow();
    const staged = new Map<string, T>();
    const problems = edits.map(({ rowId, key, value, version, by }): EditResult | undefined => {
      const row = rows.get(rowId);
      if (!row) return { status: "rejected", message: "This row no longer exists." };
      const read = version === row.version ? row.data : past.get(version);
      const current = getValue(row.data, key);
      if (!read || !isSame(getValue(read, key), current))
        return { status: "conflict", current, version: row.version };
      const data = staged.get(rowId) ?? row.data;
      const edit = { rowId, key, value, version, ...(by && { by }) };
      const message = validate?.(edit, data);
      if (message !== undefined) return { status: "rejected", message };
      staged.set(rowId, setValue(data, key, value));
      return undefined;
    });
    const patches = [...staged].flatMap(([id, next]): RecordPatch<T>[] => {
      const patch = changedFields(rows.get(id)!.data, next);
      return patch ? [patch] : [];
    });
    const before = new Map(edits.map(({ rowId }) => [rowId, rows.get(rowId)?.version]));
    if (patches.length > 0) shared.change(patches, edits[0]!.by);
    follow();
    return edits.map(({ rowId, version: made }, at): EditResult => {
      const from = before.get(rowId)!;
      return (
        problems[at] ?? {
          status: "saved",
          version: rows.get(rowId)!.version,
          ...(from !== made && { from }),
        }
      );
    });
  };

  return {
    query: (query) => {
      follow();
      return queries.query(query);
    },
    get: (ids) => {
      follow();
      return queries.get(ids);
    },
    locate: (ids, order) => {
      follow();
      return queries.locate(ids, order);
    },
    subscribe: (listener) => {
      follow();
      let shown = arrangement;
      return shared.subscribe((ids) => {
        follow(ids);
        const isArranged = shown === arrangement;
        shown = arrangement;
        listener(isArranged ? ids : []);
      });
    },
    commit: async (edits) => runsOfOneWriter(edits).flatMap(commitRun),
  };
}

const cellKey = ({ row, column }: GridPlace) => JSON.stringify([row, column]);

const placeOf = (key: string): GridPlace => {
  const [row, column] = JSON.parse(key) as [string, string];
  return { row, column };
};

export interface CellPeople {
  names: string;
  hue: string;
}

export type RowPeople = Readonly<Record<string, CellPeople>>;

export type GridPeople = Readonly<Record<string, RowPeople>>;

export const noGridPeople: GridPeople = {};

export const peopleInRow = (shown: GridPeople, row: string | undefined): RowPeople | undefined =>
  row !== undefined && Object.hasOwn(shown, row) ? shown[row] : undefined;

export const peopleInCell = (row: RowPeople | undefined, column: string): CellPeople | undefined =>
  row && Object.hasOwn(row, column) ? row[column] : undefined;

export interface ActiveCell {
  line: number;
  column: string;
  row: string | undefined;
}

export const createGridPresence = (people: SharedPeople<GridPlace>) => {
  const { read, subscribe, open } = createPresence(people, {
    keyOf: cellKey,
    placeAt: placeOf,
    keyAt: () => undefined,
  });
  let shown = noGridPeople;
  let active: ActiveCell | null = null;
  return {
    read: () => {
      const rows = new Map<string, [string, CellPeople][]>();
      for (const [key, there] of Object.entries(read())) {
        const { row, column } = placeOf(key);
        const cells = rows.get(row) ?? [];
        rows.set(row, cells);
        cells.push([column, { names: namesOf(there), hue: there[0]!.hue }]);
      }
      const next = [...rows].map(([row, cells]) => [row, Object.fromEntries(cells)] as const);
      shown = keepEqual(shown, Object.fromEntries(next));
      return shown;
    },
    subscribe,
    moveTo: (next: ActiveCell | null) => {
      const isSameLine = next?.line === active?.line && next?.column === active?.column;
      if (next && next.row === undefined && isSameLine) return;
      active = next;
      open(next?.row === undefined ? undefined : cellKey({ row: next.row, column: next.column }));
    },
  };
};
