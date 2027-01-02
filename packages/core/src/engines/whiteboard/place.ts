import type { WhiteboardPoint } from "./contract.ts";
import type { PlacedWhiteboardItem } from "./connector.ts";
import type { WhiteboardChildren } from "./read.ts";

export interface WhiteboardSize {
  width: number;
  height: number;
}

export interface WhiteboardArea extends WhiteboardPoint, WhiteboardSize {}

export interface WhiteboardGuide {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export type WhiteboardDirection = "left" | "right" | "up" | "down";

export const middleOf = ({ x, y, width, height }: WhiteboardArea): WhiteboardPoint => ({
  x: x + width / 2,
  y: y + height / 2,
});

export const areaAround = (areas: readonly WhiteboardArea[]): WhiteboardArea | undefined => {
  if (areas.length === 0) return undefined;
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { x, y, width, height } of areas) {
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x + width);
    bottom = Math.max(bottom, y + height);
  }
  return { x: left, y: top, width: right - left, height: bottom - top };
};

export const areasTouch = (a: WhiteboardArea, b: WhiteboardArea) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

export const isAreaInside = (inner: WhiteboardArea, outer: WhiteboardArea) =>
  inner.x >= outer.x &&
  inner.y >= outer.y &&
  inner.x + inner.width <= outer.x + outer.width &&
  inner.y + inner.height <= outer.y + outer.height;

export const isPointInside = (
  { x, y }: WhiteboardPoint,
  { x: left, y: top, width, height }: WhiteboardArea,
) => x >= left && x <= left + width && y >= top && y <= top + height;

export const areaWith = ({ x, y, width, height }: WhiteboardArea, margin: number) => ({
  x: x - margin * width,
  y: y - margin * height,
  width: (1 + 2 * margin) * width,
  height: (1 + 2 * margin) * height,
});

export const scaledArea = (
  { kind, x, y, width, height }: WhiteboardArea & { kind?: PlacedWhiteboardItem["kind"] },
  from: WhiteboardArea,
  to: WhiteboardArea,
): WhiteboardArea => {
  const across = to.width / (from.width || 1);
  const down = to.height / (from.height || 1);
  const wide = Math.max(1, Math.round(width * across));
  const inProportion = Math.round((100 * wide * height) / width) / 100;
  return {
    x: Math.round(to.x + (x - from.x) * across),
    y: Math.round(to.y + (y - from.y) * down),
    width: wide,
    height: kind === "image" ? inProportion : Math.max(1, Math.round(height * down)),
  };
};

const byPosition = <O extends PlacedWhiteboardItem>(items: readonly O[]): O[] => {
  const rows: O[][] = [];
  for (const item of items.toSorted((a, b) => a.y - b.y || a.x - b.x)) {
    const row = rows.at(-1);
    if (row && item.y < middleOf(row[0]!).y) row.push(item);
    else rows.push([item]);
  }
  return rows.flatMap((row) => row.toSorted((a, b) => a.x - b.x));
};

export const whiteboardReadingOrder = <O extends PlacedWhiteboardItem>(
  children: WhiteboardChildren<O>,
  parent?: string,
): O[] =>
  byPosition(children.get(parent) ?? []).flatMap((item) =>
    children.has(item.id) ? [item, ...whiteboardReadingOrder(children, item.id)] : item,
  );

export const nextItem = <O extends PlacedWhiteboardItem>(
  items: readonly O[],
  from: O,
  direction: WhiteboardDirection,
): O | undefined => {
  const start = middleOf(from);
  const isOnward = direction === "right" || direction === "down";
  const place = items.findIndex(({ id }) => id === from.id);
  const shared = items.filter((item, index) => {
    const { x, y } = middleOf(item);
    return x === start.x && y === start.y && (isOnward ? index > place : index < place);
  });
  const beside = isOnward ? shared[0] : shared.at(-1);
  if (beside) return beside;
  let found: O | undefined;
  let least = Infinity;
  for (const item of items) {
    if (item.id === from.id) continue;
    const middle = middleOf(item);
    const x = middle.x - start.x;
    const y = middle.y - start.y;
    const isAcross = direction === "left" || direction === "right";
    const along = (isAcross ? x : y) * (direction === "left" || direction === "up" ? -1 : 1);
    const aside = Math.abs(isAcross ? y : x);
    if (along <= 0 || aside > 2 * along) continue;
    const away = along + 2 * aside;
    if (away >= least) continue;
    least = away;
    found = item;
  }
  return found;
};

export const frameAt = <O extends PlacedWhiteboardItem>(
  stack: readonly O[],
  point: WhiteboardPoint,
  except: ReadonlySet<string> = new Set(),
): O | undefined =>
  stack.findLast(
    (item) => item.kind === "frame" && !except.has(item.id) && isPointInside(point, item),
  );

interface Line {
  at: number;
  from: number;
  to: number;
}

const linesOf = (
  { x, y, width, height }: WhiteboardArea,
  axis: "x" | "y",
  places: readonly number[] = [0, 0.5, 1],
): Line[] =>
  axis === "x"
    ? places.map((place) => ({ at: x + place * width, from: y, to: y + height }))
    : places.map((place) => ({ at: y + place * height, from: x, to: x + width }));

const nearestLine = (own: readonly Line[], others: readonly Line[], reach: number) => {
  let found: { by: number; line: Line; other: Line } | undefined;
  for (const line of own)
    for (const other of others) {
      const by = other.at - line.at;
      if (Math.abs(by) <= reach && (!found || Math.abs(by) < Math.abs(found.by)))
        found = { by, line, other };
    }
  return found;
};

const guideOf = (axis: "x" | "y", { at, from, to }: Line, other: Line): WhiteboardGuide => {
  const start = Math.min(from, other.from);
  const end = Math.max(to, other.to);
  return axis === "x"
    ? { x1: at, y1: start, x2: at, y2: end }
    : { x1: start, y1: at, x2: end, y2: at };
};

export const snapToItems = (
  area: WhiteboardArea,
  others: readonly WhiteboardArea[],
  reach: number,
  places: { x?: readonly number[]; y?: readonly number[] } = {},
): WhiteboardPoint & { guides: WhiteboardGuide[] } => {
  const x = nearestLine(
    linesOf(area, "x", places.x),
    others.flatMap((other) => linesOf(other, "x")),
    reach,
  );
  const y = nearestLine(
    linesOf(area, "y", places.y),
    others.flatMap((other) => linesOf(other, "y")),
    reach,
  );
  const by = { x: x?.by ?? 0, y: y?.by ?? 0 };
  return {
    ...by,
    guides: [
      ...(x
        ? [
            guideOf(
              "x",
              { at: x.other.at, from: x.line.from + by.y, to: x.line.to + by.y },
              x.other,
            ),
          ]
        : []),
      ...(y
        ? [
            guideOf(
              "y",
              { at: y.other.at, from: y.line.from + by.x, to: y.line.to + by.x },
              y.other,
            ),
          ]
        : []),
    ],
  };
};

const textSizes = { note: [24, 20, 16, 14, 12, 10], shape: [16, 14, 12, 10] };

const textRoom = { rectangle: 1, ellipse: 0.7, diamond: 0.5 };

const inset = 12;
const letterWidth = 0.56;
const lineHeight = 1.4;

const linesIn = (text = "") => text.split("\n");
const lettersIn = (across: number, size: number) =>
  Math.max(Math.floor(across / (size * letterWidth)), 1);
const rowsOf = (lines: readonly string[], letters: number) =>
  lines.reduce((all, line) => all + Math.max(Math.ceil((line.length * 1.1) / letters), 1), 0);

export const noteHeightFor = (text: string, { width, height }: WhiteboardSize) => {
  const size = textSizes.note.at(-1)!;
  const rows = rowsOf(linesIn(text), lettersIn(width - 2 * inset, size));
  return Math.max(height, Math.ceil(rows * size * lineHeight) + 2 * inset);
};

export const textSizeFor = (text: string): WhiteboardSize => {
  const longest = Math.max(...linesIn(text).map(({ length }) => length));
  const width = Math.min(Math.max(Math.ceil(longest * 20 * letterWidth * 1.1), 192), 480);
  const rows = rowsOf(linesIn(text), lettersIn(width, 20));
  return { width, height: Math.max(Math.ceil(rows * 20 * lineHeight), 32) };
};

const stepToFit = 16;

export const freeArea = (
  size: WhiteboardSize,
  { x: left, y: top, width: room }: Omit<WhiteboardArea, "height">,
  taken: readonly WhiteboardArea[],
): WhiteboardArea => {
  const margin = 1.5 * stepToFit;
  const right = Math.max(left + room - size.width, left);
  const after = (start: number, now: number, end: number) =>
    Math.max(start + Math.ceil((end + margin - start) / stepToFit) * stepToFit, now + stepToFit);
  let y = top;
  for (;;) {
    let below = Infinity;
    for (let x = left; x <= right;) {
      const around = {
        x: x - margin,
        y: y - margin,
        width: size.width + 2 * margin,
        height: size.height + 2 * margin,
      };
      const blocking = taken.find((area) => areasTouch(around, area));
      if (!blocking) return { x, y, ...size };
      below = Math.min(below, blocking.y + blocking.height);
      x = after(left, x, blocking.x + blocking.width);
    }
    y = after(top, y, below);
  }
};

export const itemTextSize = (
  item: PlacedWhiteboardItem,
  { width, height }: WhiteboardSize = item,
) => {
  if (item.kind === "text") return 20;
  if (item.kind !== "note" && item.kind !== "shape") return 14;
  const share = item.kind === "shape" ? textRoom[item.form] : 1;
  const across = Math.max(width * share - 2 * inset, 1);
  const down = Math.max(height * share - 2 * inset, 1);
  const lines = linesIn(item.text);
  const longest = Math.max(
    ...lines.flatMap((line) => line.split(/\s/)).map(({ length }) => length),
  );
  const sizes = textSizes[item.kind];
  return (
    sizes.find((size) => {
      const letters = lettersIn(across, size);
      const count = rowsOf(lines, letters);
      return longest <= letters && count * size * lineHeight <= down;
    }) ?? sizes.at(-1)!
  );
};
