import { groupValue } from "../pivot/memory.ts";
import type { PivotCell, PivotQuery, PivotValue } from "../pivot/source.ts";
import { addToTally, isMissing, newTally, readTally, type Tally } from "../pivot/summary.ts";
import type { Column } from "./columns.ts";
import { groupRows, pairUp } from "./group.ts";
import { matchingRows, type Columns } from "./matching.ts";

interface PathGroup {
  path: readonly PivotValue[];
  parent: PathGroup | undefined;
}

interface Paths {
  ids: Uint32Array;
  groups: readonly PathGroup[];
}

const wholeTable: PathGroup = { path: [], parent: undefined };

const pathsOf = (columns: Columns, keys: readonly string[], rows: Uint32Array): Paths => {
  let paths: Paths = { ids: new Uint32Array(rows.length), groups: [wholeTable] };
  for (const key of keys) {
    const { ids, groups } = paths;
    const inner = groupRows(columns.get(key), rows, groupValue);
    const pairs = pairUp(ids, groups.length, inner.ids, inner.values.length);
    paths = {
      ids: pairs.ids,
      groups: pairs.values.map(([outer, value]) => {
        const parent = groups[outer]!;
        return { path: [...parent.path, inner.values[value]!], parent };
      }),
    };
  }
  return paths;
};

const tallyNumbers = (
  values: Float64Array,
  rows: Uint32Array,
  ids: Uint32Array,
  tallies: readonly Tally[],
) => {
  const counts = new Uint32Array(tallies.length);
  const numbers = new Uint32Array(tallies.length);
  const sums = new Float64Array(tallies.length);
  const lows = new Float64Array(tallies.length).fill(Infinity);
  const highs = new Float64Array(tallies.length).fill(-Infinity);
  for (let at = 0; at < rows.length; at += 1) {
    const value = values[rows[at]!]! + 0;
    if (Number.isNaN(value)) continue;
    const id = ids[at]!;
    counts[id]! += 1;
    if (!Number.isFinite(value)) continue;
    numbers[id]! += 1;
    sums[id]! += value;
    if (value < lows[id]!) lows[id] = value;
    if (value > highs[id]!) highs[id] = value;
  }
  for (const [id, tally] of tallies.entries())
    Object.assign(tally, {
      count: counts[id],
      numbers: numbers[id],
      sum: sums[id],
      min: lows[id],
      max: highs[id],
    });
};

const tallyColumn = (
  column: Column | undefined,
  rows: Uint32Array,
  ids: Uint32Array,
  size: number,
): readonly Tally[] => {
  const tallies = Array.from({ length: size }, newTally);
  if (!column) return tallies;
  if (column.type === "text") {
    const { codes, entries } = column;
    const hasNumbers = entries.some(
      (entry) => typeof entry === "number" || typeof entry === "bigint",
    );
    const counted = Uint8Array.from(entries, (entry) => (isMissing(entry) ? 0 : 1));
    for (let at = 0; at < rows.length; at += 1) {
      const code = codes[rows[at]!]!;
      if (hasNumbers) addToTally(tallies[ids[at]!]!, entries[code]);
      else tallies[ids[at]!]!.count += counted[code]!;
    }
  } else if (column.type === "number") tallyNumbers(column.values, rows, ids, tallies);
  else
    for (let at = 0; at < rows.length; at += 1)
      if (!Number.isNaN(column.values[rows[at]!]!)) tallies[ids[at]!]!.count += 1;
  return tallies;
};

const addTally = (to: Tally, from: Tally) => {
  to.count += from.count;
  to.numbers += from.numbers;
  to.sum += from.sum;
  to.min = Math.min(to.min, from.min);
  to.max = Math.max(to.max, from.max);
};

const withParents = (group: PathGroup): readonly PathGroup[] =>
  group.parent ? [group, ...withParents(group.parent)] : [group];

export const pivotCells = (
  columns: Columns,
  query: PivotQuery,
  size: number,
): readonly PivotCell[] => {
  const { measures } = query;
  const rows = matchingRows(columns, query.filters, size);
  const down = pathsOf(columns, query.rows, rows);
  const across = pathsOf(columns, query.columns, rows);
  const pairs = pairUp(down.ids, down.groups.length, across.ids, across.groups.length);
  const keys = [...new Set(measures.map(({ key }) => key))];
  const tallied = keys.map((key) =>
    tallyColumn(columns.get(key), rows, pairs.ids, pairs.values.length),
  );

  const totals = new Map<PathGroup, Map<PathGroup, readonly Tally[]>>();
  const enter = (row: PathGroup, column: PathGroup) => {
    const cells = totals.get(row) ?? new Map<PathGroup, readonly Tally[]>();
    totals.set(row, cells);
    const known = cells.get(column) ?? keys.map(newTally);
    cells.set(column, known);
    return known;
  };
  const downParents = down.groups.map(withParents);
  const acrossParents = across.groups.map(withParents);
  for (const [id, [outer, inner]] of pairs.values.entries())
    for (const row of downParents[outer]!)
      for (const column of acrossParents[inner]!)
        for (const [at, tally] of enter(row, column).entries()) addTally(tally, tallied[at]![id]!);
  if (totals.size === 0) enter(wholeTable, wholeTable);

  const places = measures.map(({ key }) => keys.indexOf(key));
  return [...totals].flatMap(([row, cells]) =>
    [...cells].map(([column, tallies]) => ({
      row: row.path,
      column: column.path,
      values: measures.map(({ summary }, at) => readTally(tallies[places[at]!]!, summary)),
    })),
  );
};
