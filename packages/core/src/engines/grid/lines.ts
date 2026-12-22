import type { GridGroup } from "./source.ts";

export interface LinePlace {
  group: string;
  offset: number;
}

export interface GridLines {
  count: number;
  shape: string;
  groupAt: (line: number) => GridGroup | undefined;
  rowAt: (line: number) => number | undefined;
  lineOf: (row: number) => number;
  placeOf: (line: number) => LinePlace | undefined;
  find: (place: LinePlace) => { line: number; isHidden: boolean } | undefined;
  rowsIn: (top: number, bottom: number) => { start: number; count: number };
}

export const plainLines = (count: number): GridLines => ({
  count,
  shape: String(count),
  placeOf: () => undefined,
  find: () => undefined,
  groupAt: () => undefined,
  rowAt: (line) => (line >= 0 && line < count ? line : undefined),
  lineOf: (row) => row,
  rowsIn: (top, bottom) => ({
    start: Math.max(0, top),
    count: Math.max(0, Math.min(bottom, count - 1) - Math.max(0, top) + 1),
  }),
});

const lastAtMost = (starts: readonly number[], value: number) => {
  let low = 0;
  let high = starts.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (starts[middle]! <= value) low = middle + 1;
    else high = middle;
  }
  return low - 1;
};

export const groupLines = (
  groups: readonly GridGroup[],
  collapsedGroups: readonly string[],
): GridLines => {
  const collapsed = new Set(collapsedGroups);
  const lineStarts: number[] = [];
  const rowStarts: number[] = [];
  let lines = 0;
  let rows = 0;
  for (const { key, count } of groups) {
    lineStarts.push(lines);
    rowStarts.push(rows);
    if (collapsed.has(key)) {
      lines += 1;
      continue;
    }
    if (count === null) throw new TypeError("An open group needs a count of its rows.");
    lines += count + 1;
    rows += count;
  }
  const rowsBefore = (line: number) => {
    const at = lastAtMost(lineStarts, line - 1);
    return at < 0 ? 0 : rowStarts[at]! + line - lineStarts[at]! - 1;
  };
  return {
    count: lines,
    shape: JSON.stringify(groups.map(({ key, count }) => [key, collapsed.has(key) ? null : count])),
    placeOf: (line) => {
      const at = lastAtMost(lineStarts, line);
      return at < 0 ? undefined : { group: groups[at]!.key, offset: line - lineStarts[at]! };
    },
    find: ({ group, offset }) => {
      const at = groups.findIndex(({ key }) => key === group);
      if (at < 0) return undefined;
      const open = collapsed.has(group) ? 0 : (groups[at]!.count ?? 0);
      return { line: lineStarts[at]! + Math.min(offset, open), isHidden: offset > open };
    },
    groupAt: (line) => {
      const at = lastAtMost(lineStarts, line);
      return lineStarts[at] === line ? groups[at] : undefined;
    },
    rowAt: (line) => {
      const at = lastAtMost(lineStarts, line);
      return at < 0 || line >= lines || lineStarts[at] === line
        ? undefined
        : rowStarts[at]! + line - lineStarts[at]! - 1;
    },
    lineOf: (row) => {
      const at = lastAtMost(rowStarts, row);
      return lineStarts[at]! + 1 + row - rowStarts[at]!;
    },
    rowsIn: (top, bottom) => {
      const start = rowsBefore(Math.max(0, top));
      return { start, count: rowsBefore(Math.min(bottom + 1, lines)) - start };
    },
  };
};
