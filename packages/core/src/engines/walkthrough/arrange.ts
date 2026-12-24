import { placeCells, type Grid } from "./cells.ts";
import { stepLinks, uniqueSteps, type FlowStep, type StepLink } from "./contract.ts";
import { gapAbove, gapBefore, routeLinks, type Route, type Routes } from "./lines.ts";

export interface Size {
  width: number;
  height: number;
}

export interface Box extends Size {
  x: number;
  y: number;
}

export type Point = readonly [x: number, y: number];

export interface StepPlace extends Box {
  id: string;
}

export interface StagePlace extends Box {
  stage: string;
}

export interface LinkPlace extends StepLink {
  points: readonly Point[];
  path: string;
  middle: Point;
}

export interface FlowArrangement extends Size {
  steps: StepPlace[];
  stages: StagePlace[];
  links: LinkPlace[];
}

export interface ArrangeOptions {
  screen: Size;
  room: Size;
  down?: boolean;
  leastZoom?: number;
}

const side = 28;
const head = 60;
const track = 18;
const edge = 12;
const corner = 22;
const arrow = 12;
const labelHeight = 40;

const labelWidth = (label: string) => label.length * 10 + 36;

interface Gaps {
  starts: number[];
  centers: number[];
  end: number;
}

const measure = (
  count: number,
  cell: number,
  gap: (index: number) => { before: number; width: number; after: number },
): Gaps => {
  const starts: number[] = [];
  const centers: number[] = [];
  let at = 0;
  let end = 0;
  for (let index = 0; index <= count; index++) {
    const { before, width, after } = gap(index);
    centers.push(at + before + width / 2);
    end = at + before + width;
    starts.push(end + after);
    at = end + after + cell;
  }
  return { starts, centers, end };
};

const tidy = (points: readonly Point[]) =>
  points.filter((point, index) => {
    const next = points[index + 1];
    return !next || next[0] !== point[0] || next[1] !== point[1];
  });

const round = (value: number) => Math.round(value * 10) / 10;

const draw = (points: readonly Point[]) => {
  const at = ([x, y]: Point) => `${round(x)} ${round(y)}`;
  const towards = (from: Point, to: Point, by: number): Point => {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    return [
      from[0] + ((to[0] - from[0]) / length) * by,
      from[1] + ((to[1] - from[1]) / length) * by,
    ];
  };
  const turns = points.slice(1, -1).map((point, index) => {
    const before = points[index]!;
    const after = points[index + 2]!;
    const reach = Math.min(
      corner,
      Math.hypot(point[0] - before[0], point[1] - before[1]) / 2,
      Math.hypot(after[0] - point[0], after[1] - point[1]) / 2,
    );
    return `L${at(towards(point, before, reach))}Q${at(point)} ${at(towards(point, after, reach))}`;
  });
  const end = points.at(-1)!;
  const [x, y] = towards(end, points.at(-2)!, arrow);
  const [across, along] = [(end[1] - y) * 0.75, (end[0] - x) * 0.75];
  const tip = `M${at([x + across, y + along])}L${at(end)}L${at([x - across, y - along])}`;
  return `M${at(points[0]!)}${turns.join("")}L${at(end)}${tip}`;
};

const touches = (a: Box, b: Box, room: number) =>
  a.x < b.x + b.width + room &&
  b.x < a.x + a.width + room &&
  a.y < b.y + b.height + room &&
  b.y < a.y + a.height + room;

const place = (
  grid: Grid,
  { routes, tracks }: Routes,
  screen: Size,
  down: boolean,
): FlowArrangement => {
  const main = down ? screen.height : screen.width;
  const cross = down ? screen.width : screen.height;
  const [beforeColumn, aboveRow] = down ? [head, side] : [side, head];
  const wide = (channel: string, extra: number) => {
    const count = tracks.get(channel);
    return count === undefined ? 0 : count * track + extra;
  };
  const columns = measure(grid.columns, main, (index) => {
    const width = wide(gapBefore(index), 24);
    const isOuter = index === 0 || index === grid.columns;
    return {
      before: index === 0 ? 0 : side,
      width: isOuter ? Math.max(edge, width) : Math.max(82, width),
      after: index === grid.columns ? 0 : beforeColumn,
    };
  });
  const rows = measure(grid.rows, cross, (index) => {
    const width = wide(gapAbove(index), 24);
    const isLast = index === grid.rows;
    if (index === 0 || isLast)
      return {
        before: isLast ? side : 0,
        width: Math.max(edge, width),
        after: isLast ? 0 : aboveRow,
      };
    return grid.bands.has(index)
      ? { before: side, width: Math.max(50, width), after: aboveRow }
      : { before: 0, width: Math.max(100, width + 16), after: 0 };
  });
  const turn = (along: number, across: number): Point => (down ? [across, along] : [along, across]);
  const lane = (centers: readonly number[], index: number, run: NonNullable<Route["out"]>) =>
    centers[index]! + (run.track - (tracks.get(run.channel)! - 1) / 2) * track;

  const steps = [...grid.cells].map(([id, { column, row }]): StepPlace => {
    const [x, y] = turn(columns.starts[column]!, rows.starts[row]!);
    return { id, x, y, ...screen };
  });
  const boxes = new Map(steps.map((step) => [step.id, step]));
  const [width, height] = turn(columns.end, rows.end);

  const pointsOf = ({ from, to, leaves, enters, out, along, back }: Route): Point[] => {
    const start = columns.starts[from.column]! + main;
    const end = columns.starts[to.column]!;
    const leave = rows.starts[from.row]! + cross * leaves;
    const enter = rows.starts[to.row]! + cross * enters;
    if (!out) return [turn(start, leave), turn(end, enter)];
    if (!along || !back) {
      const x = lane(columns.centers, to.column, out);
      return [turn(start, leave), turn(x, leave), turn(x, enter), turn(end, enter)];
    }
    const away = lane(columns.centers, from.column + 1, out);
    const near = lane(columns.centers, to.column, back);
    const y = lane(rows.centers, Number(along.channel.split(" ")[1]), along);
    return [
      turn(start, leave),
      turn(away, leave),
      turn(away, y),
      turn(near, y),
      turn(near, enter),
      turn(end, enter),
    ];
  };

  const labels: Box[] = [];
  const middleOf = (label: string | undefined, points: readonly Point[]): Point => {
    const spots = points.slice(1).flatMap((point, index) =>
      [0.5, 0.35, 0.65, 0.2, 0.8, 0.1, 0.9].map((part): Point => {
        const from = points[index]!;
        return [from[0] + (point[0] - from[0]) * part, from[1] + (point[1] - from[1]) * part];
      }),
    );
    if (!label) return spots[0]!;
    const boxAt = ([x, y]: Point): Box => ({
      x: x - labelWidth(label) / 2,
      y: y - labelHeight / 2,
      width: labelWidth(label),
      height: labelHeight,
    });
    const isFree = (box: Box) =>
      box.x >= 0 &&
      box.x + box.width <= width &&
      !labels.some((other) => touches(box, other, 6)) &&
      !steps.some((step) => touches(box, step, 2));
    const spot = spots.find((each) => isFree(boxAt(each))) ?? spots[0]!;
    labels.push(boxAt(spot));
    return spot;
  };

  return {
    width,
    height,
    steps,
    stages: grid.stages.flatMap(({ stage, steps: inside }) => {
      if (!stage) return [];
      const around = inside.map(({ id }) => boxes.get(id)!);
      const x = Math.min(...around.map((box) => box.x)) - side;
      const y = Math.min(...around.map((box) => box.y)) - head;
      return [
        {
          stage,
          x,
          y,
          width: Math.max(...around.map((box) => box.x + box.width)) + side - x,
          height: Math.max(...around.map((box) => box.y + box.height)) + side - y,
        },
      ];
    }),
    links: routes.map((route) => {
      const points = tidy(pointsOf(route));
      return {
        ...route.link,
        points,
        path: draw(points),
        middle: middleOf(route.link.label, points),
      };
    }),
  };
};

export const zoomToFit = (content: Size, room: Size, most = 1): number =>
  Math.min(most, room.width / content.width, room.height / content.height);

export const arrangeSteps = (
  given: readonly FlowStep[],
  { screen, room, down = false, leastZoom = 0.35 }: ArrangeOptions,
): FlowArrangement => {
  const steps = uniqueSteps(given);
  const links = stepLinks(steps);
  const cellsIn = placeCells(steps, links);
  const arrange = (most: number) => {
    const grid = cellsIn(most);
    return place(grid, routeLinks(grid, links), screen, down);
  };
  const line = arrange(Infinity);
  if (down || zoomToFit(line, room) >= leastZoom) return line;
  const { columns, widest } = cellsIn(Infinity);
  let best = line;
  for (let most = columns - 1; most > 0; most--) {
    const next = arrange(most);
    const gain = most < widest ? 1.25 : 1.02;
    if (zoomToFit(next, room) > zoomToFit(best, room) * gain) best = next;
  }
  return best;
};
