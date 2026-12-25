import type {
  WhiteboardBoxItem,
  WhiteboardConnector,
  WhiteboardContent,
  WhiteboardEnd,
  WhiteboardItem,
  WhiteboardPoint,
} from "./contract.ts";
import { areaAround, middleOf, type WhiteboardArea } from "./place.ts";

export type PlacedWhiteboardConnector = WhiteboardConnector &
  WhiteboardArea & { points: readonly WhiteboardPoint[] };

export type PlacedWhiteboardItem = WhiteboardBoxItem | PlacedWhiteboardConnector;

export type FindWhiteboardBox = (id: string) => (WhiteboardArea & { form?: string }) | undefined;

type Side = WhiteboardArea & { form?: string };

const sideOf = ({ object, x, y }: WhiteboardEnd, find: FindWhiteboardBox): Side =>
  (object === undefined ? undefined : find(object)) ?? { x, y, width: 0, height: 0 };

const edgeTowards = (side: Side, target: WhiteboardPoint): WhiteboardPoint => {
  const middle = middleOf(side);
  const x = target.x - middle.x;
  const y = target.y - middle.y;
  const across = Math.abs(x) / (side.width / 2 || 1);
  const down = Math.abs(y) / (side.height / 2 || 1);
  if (side.width === 0 || side.height === 0) return middle;
  const away =
    side.form === "ellipse"
      ? Math.hypot(across, down)
      : side.form === "diamond"
        ? across + down
        : Math.max(across, down);
  const share = away > 1 ? 1 / away : 0;
  return { x: middle.x + x * share, y: middle.y + y * share };
};

const gapBetween = (from: number, fromSize: number, to: number, toSize: number) =>
  Math.max(to - (from + fromSize), from - (to + toSize));

const sidePoints = (from: Side, to: Side): WhiteboardPoint[] | undefined => {
  const gapX = gapBetween(from.x, from.width, to.x, to.width);
  const gapY = gapBetween(from.y, from.height, to.y, to.height);
  if (Math.max(gapX, gapY) <= 0) return undefined;
  const start = middleOf(from);
  const end = middleOf(to);
  if (gapX >= gapY) {
    const way = end.x > start.x ? 1 : -1;
    start.x += (way * from.width) / 2;
    end.x -= (way * to.width) / 2;
    if (start.y === end.y) return [start, end];
    const x = (start.x + end.x) / 2;
    return [start, { x, y: start.y }, { x, y: end.y }, end];
  }
  const way = end.y > start.y ? 1 : -1;
  start.y += (way * from.height) / 2;
  end.y -= (way * to.height) / 2;
  if (start.x === end.x) return [start, end];
  const y = (start.y + end.y) / 2;
  return [start, { x: start.x, y }, { x: end.x, y }, end];
};

export const placeConnector = (
  { from, to, line }: Pick<WhiteboardConnector, "from" | "to" | "line">,
  find: FindWhiteboardBox,
): WhiteboardArea & { points: readonly WhiteboardPoint[] } => {
  const start = sideOf(from, find);
  const end = sideOf(to, find);
  const points = (line === "straight" ? undefined : sidePoints(start, end)) ?? [
    edgeTowards(start, middleOf(end)),
    edgeTowards(end, middleOf(start)),
  ];
  const area = areaAround(points.map((point) => ({ ...point, width: 0, height: 0 })))!;
  return { ...area, points };
};

export const placeWhiteboardItems = ({
  objects,
}: WhiteboardContent<WhiteboardItem>): PlacedWhiteboardItem[] => {
  const boxes = new Map(
    objects.flatMap((item) => (item.kind === "connector" ? [] : [[item.id, item] as const])),
  );
  return objects.map((item) =>
    item.kind === "connector" ? { ...item, ...placeConnector(item, (id) => boxes.get(id)) } : item,
  );
};

const corner = 8;
const headLength = 10;
const headAngle = Math.PI / 6;

const towards = (from: WhiteboardPoint, to: WhiteboardPoint, length: number) => {
  const away = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  return {
    x: from.x + ((to.x - from.x) * length) / away,
    y: from.y + ((to.y - from.y) * length) / away,
  };
};

const distance = (from: WhiteboardPoint, to: WhiteboardPoint) =>
  Math.hypot(to.x - from.x, to.y - from.y);

export const connectorPath = (
  points: readonly WhiteboardPoint[],
  { line = "elbow", arrows = "end" }: Pick<WhiteboardConnector, "line" | "arrows">,
  { x: left, y: top }: WhiteboardPoint,
  scale = 1,
) => {
  const show = ({ x, y }: WhiteboardPoint) =>
    `${Math.round((x - left) * scale * 10) / 10} ${Math.round((y - top) * scale * 10) / 10}`;
  const headAt = (tip: WhiteboardPoint, before: WhiteboardPoint) => {
    if (distance(tip, before) === 0) return "";
    const angle = Math.atan2(tip.y - before.y, tip.x - before.x);
    const [first, second] = [angle - headAngle, angle + headAngle].map((turn) => ({
      x: tip.x - headLength * Math.cos(turn),
      y: tip.y - headLength * Math.sin(turn),
    }));
    return `M${show(first!)}L${show(tip)}L${show(second!)}`;
  };
  const start = points[0]!;
  const end = points.at(-1)!;
  const inner = points.slice(1, -1);
  const body =
    line === "curved" && inner.length === 2
      ? `C${inner.map(show).join(" ")} ${show(end)}`
      : [
          ...inner.map((point, index) => {
            const before = points[index]!;
            const after = points[index + 2]!;
            const bend = Math.min(corner, distance(before, point) / 2, distance(point, after) / 2);
            return `L${show(towards(point, before, bend))}Q${show(point)} ${show(towards(point, after, bend))}`;
          }),
          `L${show(end)}`,
        ].join("");
  return [
    `M${show(start)}${body}`,
    arrows === "none" ? "" : headAt(end, points.at(-2)!),
    arrows === "both" ? headAt(start, points[1]!) : "",
  ].join("");
};
