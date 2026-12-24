import type { FlowStep, StepLink } from "./contract.ts";

export interface Cell {
  column: number;
  row: number;
}

interface StageCells {
  cells: Map<string, Cell>;
  columns: number;
  rows: number;
}

export interface Grid {
  cells: Map<string, Cell>;
  stages: { stage: string | undefined; steps: readonly FlowStep[] }[];
  columns: number;
  rows: number;
  widest: number;
  bands: Set<number>;
}

const key = (column: number, row: number) => `${column},${row}`;

type Placer = (most: number) => StageCells;

const stagePlacer = (
  steps: readonly FlowStep[],
  links: readonly StepLink[],
  order: ReadonlyMap<string, number>,
): Placer => {
  const inside = new Set(steps.map(({ id }) => id));
  const forward = links.filter(({ from, to }) => order.get(from)! < order.get(to)!);
  const incoming = Map.groupBy(
    forward.filter(({ from, to }) => inside.has(from) && inside.has(to)),
    ({ to }) => to,
  );
  const outgoing = Map.groupBy(forward, ({ from }) => from);
  const depths = new Map<string, number>();
  for (const { id } of steps)
    depths.set(
      id,
      Math.max(0, ...(incoming.get(id) ?? []).map(({ from }) => depths.get(from)! + 1)),
    );
  const depth = Math.max(...depths.values()) + 1;
  return (most) => {
    const columns = Math.min(most, depth);
    const cells = new Map<string, Cell>();
    const lines = Map.groupBy(steps, ({ id }) => Math.floor(depths.get(id)! / columns));
    let top = 0;
    for (let line = 0; line * columns < depth; line++) {
      const taken = new Set<string>();
      let bottom = top;
      for (const { id } of lines.get(line)!) {
        const column = depths.get(id)! % columns;
        const before = cells.get(incoming.get(id)?.[0]?.from ?? "");
        let row = Math.max(top, before?.row ?? top);
        while (taken.has(key(column, row))) row++;
        cells.set(id, { column, row });
        taken.add(key(column, row));
        bottom = Math.max(bottom, row + 1);
        const first = outgoing.get(id)?.[0];
        if (first && first.count > 1 && !inside.has(first.to))
          for (let next = column + 1; next < columns; next++) taken.add(key(next, row));
      }
      top = bottom;
    }
    return { cells, columns, rows: top };
  };
};

const blocksOf = (steps: readonly FlowStep[]) => {
  let run = 0;
  const blocks = Map.groupBy(steps, ({ stage }, index) => {
    if (stage) return stage;
    if (steps[index - 1]?.stage) run++;
    return run;
  });
  return [...blocks.values()];
};

export const placeCells = (
  steps: readonly FlowStep[],
  links: readonly StepLink[],
): ((most: number) => Grid) => {
  const order = new Map(steps.map(({ id }, index) => [id, index]));
  const stages = blocksOf(steps).map((inside) => ({
    stage: inside[0]!.stage,
    steps: inside,
    place: stagePlacer(inside, links, order),
  }));
  return (most) => {
    const cells = new Map<string, Cell>();
    const bands = new Set([0]);
    let column = 0;
    let row = 0;
    let height = 0;
    let columns = 0;
    let widest = 0;
    for (const { place } of stages) {
      const stage = place(most);
      if (column > 0 && column + stage.columns > most) {
        row += height;
        column = 0;
        height = 0;
        bands.add(row);
      }
      for (const [id, cell] of stage.cells)
        cells.set(id, { column: column + cell.column, row: row + cell.row });
      column += stage.columns;
      columns = Math.max(columns, column);
      height = Math.max(height, stage.rows);
      widest = Math.max(widest, stage.columns);
    }
    return { cells, stages, columns, rows: row + height, widest, bands };
  };
};
