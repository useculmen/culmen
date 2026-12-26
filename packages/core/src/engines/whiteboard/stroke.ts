import type { WhiteboardPoint, WhiteboardStroke, WhiteboardThickness } from "./contract.ts";
import { areaAround, type WhiteboardSize } from "./place.ts";

export const thicknessOf: Readonly<Record<WhiteboardThickness, number>> = {
  thin: 2,
  medium: 4,
  thick: 8,
};

const awayFrom = (point: WhiteboardPoint, start: WhiteboardPoint, end: WhiteboardPoint) => {
  const [across, down] = [end.x - start.x, end.y - start.y];
  const share =
    ((point.x - start.x) * across + (point.y - start.y) * down) / (across ** 2 + down ** 2 || 1);
  const along = Math.min(Math.max(share, 0), 1);
  return Math.hypot(point.x - start.x - along * across, point.y - start.y - along * down);
};

const withoutExtras = (points: readonly WhiteboardPoint[], most: number) => {
  const kept = new Set([0, points.length - 1]);
  const spans: [number, number][] = [[0, points.length - 1]];
  for (let span = spans.pop(); span; span = spans.pop()) {
    const [first, last] = span;
    let [farthest, away] = [0, most];
    for (let index = first + 1; index < last; index += 1) {
      const by = awayFrom(points[index]!, points[first]!, points[last]!);
      if (by > away) [farthest, away] = [index, by];
    }
    if (farthest === 0) continue;
    kept.add(farthest);
    spans.push([first, farthest], [farthest, last]);
  }
  const [first, ...others] = points.filter((_, index) => kept.has(index));
  const isDot = others.length < 2 && others.every((last) => awayFrom(last, first!, first!) <= most);
  return isDot ? [first!] : [first!, ...others];
};

const tenths = (value: number) => Math.round(value * 10) / 10;

export const strokeThrough = (
  points: readonly WhiteboardPoint[],
  detail: number,
): Pick<WhiteboardStroke, "x" | "y" | "width" | "height" | "points"> => {
  const area = areaAround(points.map((point) => ({ ...point, width: 0, height: 0 })))!;
  const [x, y] = [tenths(area.x), tenths(area.y)];
  return {
    x,
    y,
    width: Math.max(tenths(area.width), 1),
    height: Math.max(tenths(area.height), 1),
    points: withoutExtras(points, detail).flatMap((point) => [
      tenths(point.x - x),
      tenths(point.y - y),
    ]),
  };
};

const pairs = (points: readonly number[]): WhiteboardPoint[] =>
  Array.from({ length: Math.floor(points.length / 2) }, (_, index) => ({
    x: points[2 * index]!,
    y: points[2 * index + 1]!,
  }));

const show = ({ x, y }: WhiteboardPoint) => `${tenths(x)} ${tenths(y)}`;

export const smoothPath = (points: readonly WhiteboardPoint[]) => {
  const [first, ...rest] = points;
  const last = rest.at(-1);
  if (!first) return "";
  if (!last) return `M${show(first)}h0.01`;
  const bends = rest.slice(0, -1).map((point, index) => {
    const next = rest[index + 1]!;
    return `Q${show(point)} ${show({ x: (point.x + next.x) / 2, y: (point.y + next.y) / 2 })}`;
  });
  return `M${show(first)}${bends.join("")}L${show(last)}`;
};

export const strokePath = (
  { points }: Pick<WhiteboardStroke, "points">,
  { width, height }: WhiteboardSize,
) => {
  const drawn = pairs(points);
  const [across, down] = drawn.reduce(
    ([right, bottom], { x, y }) => [Math.max(right, x), Math.max(bottom, y)],
    [1, 1],
  );
  return smoothPath(drawn.map(({ x, y }) => ({ x: (x * width) / across, y: (y * height) / down })));
};
