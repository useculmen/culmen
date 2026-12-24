import type { Cell, Grid } from "./cells.ts";
import type { StepLink } from "./contract.ts";

interface Run {
  channel: string;
  start: number;
  end: number;
  track: number;
}

export interface Route {
  link: StepLink;
  from: Cell;
  to: Cell;
  leaves: number;
  enters: number;
  out?: Run;
  along?: Run;
  back?: Run;
}

export interface Routes {
  routes: Route[];
  tracks: ReadonlyMap<string, number>;
}

export const gapBefore = (column: number) => `column ${column}`;
export const gapAbove = (row: number) => `row ${row}`;

const middle = 0.42;
const nearlyStraight = 0.13;

const spread = (index: number, count: number, first: number, last: number) =>
  count < 2 ? middle : first + ((last - first) * index) / (count - 1);

export const routeLinks = ({ cells }: Grid, links: readonly StepLink[]): Routes => {
  const runs: Run[] = [];
  const run = (channel: string, a: number, b: number): Run => {
    const added = { channel, start: Math.min(a, b), end: Math.max(a, b), track: 0 };
    runs.push(added);
    return added;
  };
  const full = new Set([...cells.values()].map(({ column, row }) => `${column},${row}`));
  const isClear = (from: Cell, to: Cell) => {
    if (from.row !== to.row || to.column <= from.column) return false;
    for (let column = from.column + 1; column < to.column; column++)
      if (full.has(`${column},${from.row}`)) return false;
    return true;
  };
  const arriving = new Map(
    [...Map.groupBy(links, ({ to }) => to)].map(([to, list]) => [
      to,
      list.toSorted((a, b) => cells.get(a.from)!.row - cells.get(b.from)!.row),
    ]),
  );
  const routes = links.map((link): Route => {
    const from = cells.get(link.from)!;
    const to = cells.get(link.to)!;
    const others = arriving.get(link.to)!;
    const leaves = spread(link.index, link.count, 0.36, 0.86);
    const enters = spread(others.indexOf(link), others.length, 0.24, 0.84);
    const ends = { link, from, to, leaves, enters };
    if (isClear(from, to) || to.column === from.column + 1)
      return from.row === to.row && Math.abs(leaves - enters) < nearlyStraight
        ? { ...ends, enters: leaves }
        : { ...ends, out: run(gapBefore(to.column), from.row + leaves, to.row + enters) };
    const row = to.row > from.row ? to.row : to.row < from.row ? from.row : from.row + 1;
    return {
      ...ends,
      out: run(gapBefore(from.column + 1), from.row + leaves, row),
      along: run(gapAbove(row), from.column + 1, to.column),
      back: run(gapBefore(to.column), row, to.row + enters),
    };
  });
  const tracks = new Map<string, number>();
  for (const [channel, list] of Map.groupBy(runs, (each) => each.channel)) {
    const ends: number[] = [];
    for (const each of list.toSorted((a, b) => a.start - b.start || a.end - b.end)) {
      const free = ends.findIndex((end) => end < each.start);
      each.track = free < 0 ? ends.length : free;
      ends[each.track] = each.end;
    }
    tracks.set(channel, ends.length);
  }
  return { routes, tracks };
};
