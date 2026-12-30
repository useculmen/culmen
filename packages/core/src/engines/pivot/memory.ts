import { matchesFilters } from "../../filter.ts";
import { runInSlices } from "./slices.ts";
import type { PivotCell, PivotQuery, PivotSource, PivotValue } from "./source.ts";
import { addToTally, isMissing, newTally, readTally, type Tally } from "./summary.ts";

export interface MemoryPivotOptions<T extends object> {
  rows: readonly T[];
  getValue?: (row: T, key: string) => unknown;
}

interface Group {
  path: readonly PivotValue[];
  groups: Map<PivotValue, Group>;
  tallies: Map<Group, Tally[]>;
}

const rowsInStep = 200;

const newGroup = (path: readonly PivotValue[]): Group => ({
  path,
  groups: new Map(),
  tallies: new Map(),
});

export const groupValue = (value: unknown): PivotValue => {
  if (isMissing(value)) return null;
  if (value instanceof Date) return value.toISOString();
  return typeof value === "number" || typeof value === "boolean" ? value : String(value);
};

const enter = ({ path, groups }: Group, value: PivotValue): Group => {
  const known = groups.get(value);
  if (known) return known;
  const group = newGroup([...path, value]);
  groups.set(value, group);
  return group;
};

export function createMemoryPivot<T extends object>({
  rows,
  getValue = (row, key) => (row as Record<string, unknown>)[key],
}: MemoryPivotOptions<T>): PivotSource {
  function* group(query: PivotQuery): Generator<void, readonly PivotCell[]> {
    const { filters, measures } = query;
    const allRows = newGroup([]);
    const allColumns = newGroup([]);
    const rowGroups: Group[] = [];

    for (const [at, row] of rows.entries()) {
      if (at % rowsInStep === 0) yield;
      if (!matchesFilters((key) => getValue(row, key), filters)) continue;
      const columns = [allColumns];
      for (const key of query.columns)
        columns.push(enter(columns.at(-1)!, groupValue(getValue(row, key))));
      const values = measures.map(({ key }) => getValue(row, key));
      const add = ({ tallies }: Group, to: Group) => {
        const known = tallies.get(to) ?? measures.map(newTally);
        tallies.set(to, known);
        for (const [index, value] of values.entries()) addToTally(known[index]!, value);
      };
      let into = allRows;
      for (let depth = 0; ; depth += 1) {
        if (into.tallies.size === 0) rowGroups.push(into);
        for (const column of columns) add(into, column);
        if (depth === query.rows.length) break;
        into = enter(into, groupValue(getValue(row, query.rows[depth]!)));
      }
    }

    if (rowGroups.length === 0) {
      allRows.tallies.set(allColumns, measures.map(newTally));
      rowGroups.push(allRows);
    }
    const cells: PivotCell[] = [];
    for (const { path, tallies } of rowGroups)
      for (const [column, tally] of tallies) {
        if (cells.length % rowsInStep === 0) yield;
        cells.push({
          row: path,
          column: column.path,
          values: measures.map(({ summary }, index) => readTally(tally[index]!, summary)),
        });
      }
    return cells;
  }

  return { query: (query, signal) => runInSlices(group(query), signal) };
}
