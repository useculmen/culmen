import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fitCubic } from "fit-curve";
import PathKitInit from "pathkit-wasm";
import svgpath from "svgpath";
import type { IconPath } from "../src/drawing.ts";
import type { IconShape } from "../src/model.ts";
import { motionStyle } from "./motion.ts";

export interface Drawing extends IconShape {
  means: string;
  words: string[];
  filled?: true;
  overlap?: "line" | "body";
}

export type Drawings = Record<string, Drawing>;

export const importName = (name: string) =>
  `${name.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase())}Icon`;

type Point = [number, number];
type Cubic = { points: [Point, Point, Point, Point]; straight: boolean };
type Subpath = { cubics: Cubic[]; closed: boolean };
type Part = { path: string; kind: "stroke" | "outline" | "fill"; index: number };

const LINE = 1.75;
const FILLED_LINE = 2.25;
const RING_LINE = 3;
const GAP = 1.2;
const TOLERANCE = 0.06;
const SHORTEST = 1.2;
const LIVE_AREA = [1.4, 22.6] as const;
const LARGE_SPOT = 14;
const SAMPLES = 48;

const require = createRequire(import.meta.url);
const kit = await PathKitInit({
  wasmBinary: readFileSync(require.resolve("pathkit-wasm/bin/pathkit.wasm")),
});

const round = (value: number) => Math.round(value * 100) / 100;
const print = ([x, y]: Point) => `${round(x)} ${round(y)}`;
const distance = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const mix = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];

function split({ points: [a, b, c, d], straight }: Cubic, t: number): [Cubic, Cubic] {
  const ab = mix(a, b, t);
  const bc = mix(b, c, t);
  const cd = mix(c, d, t);
  const left = mix(ab, bc, t);
  const right = mix(bc, cd, t);
  const middle = mix(left, right, t);
  return [
    { points: [a, ab, left, middle], straight },
    { points: [middle, right, cd, d], straight },
  ];
}

const pointAt = (cubic: Cubic, t: number) => split(cubic, t)[0].points[3];

function parse(path: string): Subpath[] {
  const subpaths: Subpath[] = [];
  let at: Point = [0, 0];
  let start: Point = [0, 0];
  const lineTo = (to: Point) => {
    if (distance(at, to) > 0.004)
      subpaths.at(-1)!.cubics.push({
        points: [at, mix(at, to, 1 / 3), mix(at, to, 2 / 3), to],
        straight: true,
      });
    at = to;
  };
  svgpath(path)
    .abs()
    .unarc()
    .unshort()
    .iterate(([command, ...values]) => {
      const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0] = values;
      if (command === "M") {
        at = start = [a, b];
        subpaths.push({ cubics: [], closed: false });
      } else if (command === "L") lineTo([a, b]);
      else if (command === "H") lineTo([a, at[1]]);
      else if (command === "V") lineTo([at[0], a]);
      else if (command === "Z") {
        lineTo(start);
        subpaths.at(-1)!.closed = true;
      } else if (command === "C") {
        subpaths.at(-1)!.cubics.push({ points: [at, [a, b], [c, d], [e, f]], straight: false });
        at = [e, f];
      } else if (command === "Q") {
        const to: Point = [c, d];
        subpaths.at(-1)!.cubics.push({
          points: [at, mix(at, [a, b], 2 / 3), mix(to, [a, b], 2 / 3), to],
          straight: false,
        });
        at = to;
      } else throw new Error(`${command} is not a path command the build reads`);
    });
  return subpaths;
}

export const outline = (path: string) =>
  parse(path).map(({ cubics }) => [
    ...cubics.flatMap((cubic) =>
      Array.from({ length: cubic.straight ? 12 : 24 }, (_, step) =>
        pointAt(cubic, step / (cubic.straight ? 12 : 24)),
      ),
    ),
    ...cubics.slice(-1).map((cubic) => cubic.points[3]),
  ]);

const area = (points: Point[]) =>
  Math.abs(
    points.reduce((sum, [x, y], index) => {
      const [nextX, nextY] = points[(index + 1) % points.length]!;
      return sum + x * nextY - nextX * y;
    }, 0) / 2,
  );

function encloses(points: Point[], [x, y]: Point) {
  let inside = false;
  points.forEach((a, index) => {
    const b = points.at(index - 1)!;
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0])
      inside = !inside;
  });
  return inside;
}

function distanceToSegment(point: Point, a: Point, b: Point) {
  const length = distance(a, b) ** 2;
  const along = (point[0] - a[0]) * (b[0] - a[0]) + (point[1] - a[1]) * (b[1] - a[1]);
  return distance(point, mix(a, b, length ? Math.max(0, Math.min(1, along / length)) : 0));
}

function partsOf({ spots = [], peak, filled }: Drawing): Part[] {
  return [
    ...spots.map((path, index): Part => ({
      path,
      index,
      kind: !filled && area(outline(path)[0]!) > LARGE_SPOT ? "outline" : "fill",
    })),
    ...(peak ? [{ path: peak, index: 0, kind: "stroke" } satisfies Part] : []),
  ];
}

function distanceToParts(parts: Part[]) {
  const shapes = parts.flatMap(({ path, kind }) =>
    outline(path).map((points) => ({ points, kind, reach: kind === "fill" ? 0 : LINE / 2 })),
  );
  return (point: Point) => {
    let nearest = Infinity;
    for (const { points, kind, reach } of shapes) {
      if (kind !== "stroke" && encloses(points, point)) return -1;
      for (let index = 1; index < points.length; index++)
        nearest = Math.min(
          nearest,
          distanceToSegment(point, points[index - 1]!, points[index]!) - reach,
        );
    }
    return nearest;
  };
}

const printCubics = (cubics: Cubic[], closed = false) =>
  `M${print(cubics[0]!.points[0])}${cubics
    .map(({ points: [, b, c, d], straight }) =>
      straight ? `L${print(d)}` : `C${print(b)} ${print(c)} ${print(d)}`,
    )
    .join("")}${closed ? "z" : ""}`;

const lengthOf = (cubics: Cubic[]) =>
  cubics.reduce((sum, cubic) => {
    for (let step = 1; step <= 8; step++)
      sum += distance(pointAt(cubic, (step - 1) / 8), pointAt(cubic, step / 8));
    return sum;
  }, 0);

function cutAround(
  path: string,
  gapAt: (point: Point) => number,
  shortest: number,
  report: (problem: string) => void,
) {
  const limit = LINE / 2 + GAP;
  return parse(path)
    .map(({ cubics, closed }) => {
      const gaps = cubics.map((cubic) =>
        Array.from({ length: SAMPLES + 1 }, (_, step) => gapAt(pointAt(cubic, step / SAMPLES))),
      );
      const nearest = Math.min(...gaps.flat());
      if (nearest >= limit - TOLERANCE) return printCubics(cubics, closed);
      if (nearest > LINE / 2 + 0.02)
        report(`comes ${round(nearest - LINE / 2)} from its peak, and the gap is ${GAP}`);

      const runs: { cubics: Cubic[]; first: number; last: number }[] = [];
      cubics.forEach((cubic, position) => {
        const clear = gaps[position]!.map((gap) => gap >= limit);
        for (let from = clear.indexOf(true); from !== -1;) {
          const blocked = clear.indexOf(false, from);
          const to = blocked === -1 ? SAMPLES : blocked - 1;
          if (to > from) {
            let piece = to < SAMPLES ? split(cubic, to / SAMPLES)[0] : cubic;
            if (from > 0) piece = split(piece, from / to)[1];
            const start = position + from / SAMPLES;
            const previous = runs.at(-1);
            if (from === 0 && previous?.last === start) {
              previous.cubics.push(piece);
              previous.last = position + to / SAMPLES;
            } else runs.push({ cubics: [piece], first: start, last: position + to / SAMPLES });
          }
          from = blocked === -1 ? -1 : clear.indexOf(true, blocked);
        }
      });
      if (closed && runs.length > 1 && runs[0]!.first === 0 && runs.at(-1)!.last === cubics.length)
        runs[0]!.cubics.unshift(...runs.pop()!.cubics);

      return runs
        .filter((run) => {
          const length = lengthOf(run.cubics);
          if (length < shortest && length > 0.25) report(`leaves a scrap ${round(length)} long`);
          return length >= shortest;
        })
        .map((run) => printCubics(run.cubics))
        .join("");
    })
    .join("");
}

const stroked = (path: string, width: number) => {
  const shape = kit.FromSVGString(path);
  shape.stroke({ width, join: kit.StrokeJoin.ROUND, cap: kit.StrokeCap.ROUND });
  shape.simplify();
  return shape;
};

type Shape = ReturnType<typeof stroked>;

const combine = (a: Shape, b: Shape, operation: keyof typeof kit.PathOp) => {
  const result = a.copy();
  result.op(b, kit.PathOp[operation]);
  return result;
};

type Sample = { at: Point; corner: boolean };

function sampleOutline(cubics: Cubic[]) {
  const long = ({ points, straight }: Cubic) => straight && distance(points[0], points[3]) > 0.7;
  const samples: Sample[] = [];
  cubics.forEach((cubic, index) => {
    const isLong = long(cubic);
    const steps = isLong
      ? 1
      : cubic.straight
        ? Math.max(1, Math.ceil(distance(cubic.points[0], cubic.points[3]) / 0.1))
        : 8;
    for (let step = 0; step < steps; step++) {
      const at = pointAt(cubic, step / steps);
      const corner = step === 0 && (isLong || long(cubics.at(index - 1)!));
      const previous = samples.at(-1);
      if (previous && distance(previous.at, at) <= 0.02) previous.corner ||= corner;
      else samples.push({ at, corner });
    }
  });
  return samples;
}

const direction = (from: Point, to: Point): Point => {
  const length = distance(from, to) || 1;
  return [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
};

function smooth(shape: Shape) {
  return parse(shape.toSVGString())
    .map(({ cubics }) => {
      const samples = sampleOutline(cubics);
      const count = samples.length;
      if (count < 4 || area(samples.map(({ at }) => at)) < 0.06) return "";
      const point = (index: number) => samples[(index + count) % count]!.at;
      const bend = (index: number) => {
        const before = direction(point(index - 1), point(index));
        const after = direction(point(index), point(index + 1));
        return Math.acos(Math.max(-1, Math.min(1, before[0] * after[0] + before[1] * after[1])));
      };
      const sharp = (index: number) => samples[index % count]!.corner || bend(index) > 0.5;

      const corners = samples.flatMap((_, index) => (sharp(index) ? [index] : []));
      const stops = [
        ...new Set([
          ...corners,
          ...(corners.length < 2
            ? [0, 1, 2, 3].map(
                (quarter) => ((corners[0] ?? 0) + Math.round((quarter * count) / 4)) % count,
              )
            : []),
        ]),
      ].toSorted((a, b) => a - b);

      const drawn = stops.map((from, position) => {
        const next = stops[(position + 1) % stops.length]!;
        const to = next <= from ? next + count : next;
        const run = Array.from({ length: to - from + 1 }, (_, step) => point(from + step));
        const first = run[0]!;
        const last = run.at(-1)!;
        if (run.length < 3 || run.every((at) => distanceToSegment(at, first, last) < 0.012))
          return `L${print(last)}`;
        const leaving = sharp(from)
          ? direction(run[0]!, run[1]!)
          : direction(point(from - 1), point(from + 1));
        const arriving = sharp(to)
          ? direction(run.at(-1)!, run.at(-2)!)
          : direction(point(to + 1), point(to - 1));
        return fitCubic(run, leaving, arriving, 0.0006)
          .map(([, b, c, d]) => `C${print(b)} ${print(c)} ${print(d)}`)
          .join("");
      });
      return `M${print(point(stops[0]!))}${drawn.join("")}z`;
    })
    .join("");
}

const element = (path: string, attributes: Omit<IconPath, "d"> = {}): IconPath => ({
  d: path,
  ...(Object.fromEntries(
    Object.entries(attributes).filter(([, value]) => value !== undefined),
  ) as Omit<IconPath, "d">),
});

const PEAK = "var(--culmen-icon-peak,currentColor)";
const BODY = "var(--culmen-icon-body,none)";

function drawPeak(drawing: Drawing, parts: Part[], filled: boolean) {
  return parts.map(({ path, kind, index }) => {
    const style = drawing.moves === "all" ? undefined : motionStyle(drawing, index);
    if (kind === "stroke")
      return element(path, {
        stroke: PEAK,
        "stroke-width": filled ? `${FILLED_LINE}` : undefined,
        pathLength: drawing.motion === "draw" ? "1" : undefined,
        style,
      });
    if (kind === "outline" && !filled) return element(path, { stroke: PEAK, style });
    return element(path, { fill: PEAK, stroke: "none", style });
  });
}

function drawLine(drawing: Drawing, parts: Part[], report: (problem: string) => void) {
  const { body = [], ring = [], line, detail, overlap } = drawing;
  const gapAt = distanceToParts(parts);
  const cut = (path: string, shortest = SHORTEST) => cutAround(path, gapAt, shortest, report);
  const cutBody = body.map((path) => (overlap === "body" ? path : cut(path)));
  const whole = body.map((path) =>
    parse(path)
      .map((sub) => printCubics(sub.cubics, true))
      .join(""),
  );
  const uncut = cutBody.every((path, index) => path === whole[index] || path === body[index]);
  return [
    ...(body.length
      ? uncut
        ? [element(body.join(""), { fill: BODY })]
        : [element(body.join(""), { fill: BODY, stroke: "none" }), element(cutBody.join(""))]
      : []),
    ...ring.map((path) => element(cut(path))),
    ...(line ? [element(overlap === "line" ? line : cut(line, 0.25))] : []),
    ...(detail ? [element(cut(detail))] : []),
  ].filter(({ d }) => d);
}

function drawFilled(drawing: Drawing, parts: Part[]) {
  const { body = [], ring = [], line, detail, overlap } = drawing;
  const clearance = [
    ...parts.map(({ path, kind }) =>
      kind === "stroke"
        ? stroked(path, FILLED_LINE + GAP * 2)
        : combine(kit.FromSVGString(path), stroked(path, GAP * 2), "UNION"),
    ),
    ...(detail ? [stroked(detail, LINE * 0.9)] : []),
  ].reduce((all, shape) => combine(all, shape, "UNION"), kit.NewPath());

  const punch = (shape: Shape, untouched: IconPath) =>
    combine(shape, clearance, "INTERSECT").toSVGString().length < 4
      ? untouched
      : element(smooth(combine(shape, clearance, "DIFFERENCE")), {
          fill: "currentColor",
          stroke: "none",
          "fill-rule": "evenodd",
        });

  return [
    ...body.map((path) =>
      punch(
        combine(kit.FromSVGString(path), stroked(path, LINE), "UNION"),
        element(path, { fill: "currentColor", "stroke-width": `${LINE}` }),
      ),
    ),
    ...ring.map((path) =>
      punch(stroked(path, RING_LINE), element(path, { "stroke-width": `${RING_LINE}` })),
    ),
    ...(line
      ? [
          overlap === "line"
            ? element(line, { "stroke-width": `${FILLED_LINE}` })
            : punch(
                stroked(line, FILLED_LINE),
                element(line, { "stroke-width": `${FILLED_LINE}` }),
              ),
        ]
      : []),
  ].filter(({ d }) => d);
}

function checkBounds(drawing: Drawing, parts: Part[], report: (problem: string) => void) {
  const { body = [], ring = [], line, detail } = drawing;
  const edges = [
    ...[...body, ...ring, ...[line, detail].filter((path) => path !== undefined)].map((path) => ({
      path,
      reach: LINE / 2,
    })),
    ...parts.map(({ path, kind }) => ({ path, reach: kind === "fill" ? 0 : LINE / 2 })),
  ].flatMap(({ path, reach }) =>
    outline(path)
      .flat(2)
      .flatMap((value) => [value - reach, value + reach]),
  );
  const [low, high] = [Math.min(...edges), Math.max(...edges)];
  if (low < LIVE_AREA[0] || high > LIVE_AREA[1])
    report(`reaches from ${round(low)} to ${round(high)}, outside ${LIVE_AREA.join(" to ")}`);
}

export function draw(name: string, drawing: Drawing) {
  const report = (problem: string) => {
    throw new Error(`The ${name} icon ${problem}`);
  };
  const parts = partsOf(drawing);
  checkBounds(drawing, parts, report);
  const whole = drawing.moves === "all" ? motionStyle(drawing, 0) : undefined;
  const group = (paths: IconPath[]) => ({ ...(whole && { style: whole }), paths });
  return {
    line: group([...drawLine(drawing, parts, report), ...drawPeak(drawing, parts, false)]),
    filled: group([...drawFilled(drawing, parts), ...drawPeak(drawing, parts, true)]),
  };
}
