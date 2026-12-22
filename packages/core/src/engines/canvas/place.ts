import type { Flow, FlowKind, FlowNode } from "./contract.ts";

export interface FlowPoint {
  x: number;
  y: number;
}

export interface FlowSize {
  width: number;
  height: number;
}

export interface FlowBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export type PortSide = "output" | "input";

export interface NodeLayout extends FlowSize {
  ports: Readonly<Record<string, FlowPoint>>;
}

export const flowStep = 16;

const gap = { x: 6 * flowStep, y: 2 * flowStep };

const titleHeight = 48;
const portHeight = 24;
const nodeWidth = 224;

export const portKeyOf = (node: string, side: PortSide, port: string) =>
  JSON.stringify([side, node, port]);

export const portOfKey = (key: string) => {
  const [side, node, port] = JSON.parse(key) as [PortSide, string, string];
  return { side, node, port };
};

export const hasPortRows = ({ inputs = [], outputs = [] }: FlowKind) =>
  inputs.length > 1 || outputs.length > 1;

export const expectedLayout = (node: string, kind: FlowKind | undefined): NodeLayout => {
  const inputs = kind?.inputs ?? [];
  const outputs = kind?.outputs ?? [];
  const inRows = kind !== undefined && hasPortRows(kind);
  const yOf = (index: number) =>
    inRows ? titleHeight + (index + 0.5) * portHeight : titleHeight / 2;
  return {
    width: nodeWidth,
    height: titleHeight + (inRows ? Math.max(inputs.length, outputs.length) * portHeight : 0),
    ports: Object.fromEntries([
      ...inputs.map(({ id }, at) => [portKeyOf(node, "input", id), { x: 0, y: yOf(at) }]),
      ...outputs.map(({ id }, at) => [portKeyOf(node, "output", id), { x: nodeWidth, y: yOf(at) }]),
    ]),
  };
};

const round = (value: number) => Math.round(value * 10) / 10;

export const linkPath = (from: FlowPoint, to: FlowPoint) => {
  const across = to.x - from.x;
  const reach = across >= 0 ? Math.max(across / 2, 2 * flowStep) : Math.min(-across, 10 * flowStep);
  const [x1, y1, x2, y2] = [from.x, from.y, to.x, to.y].map(round);
  return `M${x1} ${y1}C${round(from.x + reach)} ${y1} ${round(to.x - reach)} ${y2} ${x2} ${y2}`;
};

export const linkMiddle = (from: FlowPoint, to: FlowPoint): FlowPoint => ({
  x: round((from.x + to.x) / 2),
  y: round((from.y + to.y) / 2),
});

export const boxOf = ({ x, y }: FlowPoint, { width, height }: FlowSize): FlowBox => ({
  left: x,
  top: y,
  right: x + width,
  bottom: y + height,
});

export const boxAround = (boxes: readonly FlowBox[]): FlowBox | undefined =>
  boxes.length === 0
    ? undefined
    : boxes.reduce((all, box) => ({
        left: Math.min(all.left, box.left),
        top: Math.min(all.top, box.top),
        right: Math.max(all.right, box.right),
        bottom: Math.max(all.bottom, box.bottom),
      }));

const toStep = (value: number) => Math.round(value / flowStep) * flowStep;

export const freePlace = (
  wanted: FlowPoint,
  { width, height }: FlowSize,
  taken: readonly FlowBox[],
): FlowPoint => {
  const x = toStep(wanted.x);
  const y = toStep(wanted.y);
  const beside = taken.filter((box) => box.left < x + width + gap.y && box.right + gap.y > x);
  const isFree = (at: number) =>
    !beside.some((box) => box.top < at + height + gap.y && box.bottom + gap.y > at);
  for (let away = 0; ; away += flowStep) {
    if (isFree(y + away)) return { x, y: y + away };
    if (isFree(y - away)) return { x, y: y - away };
  }
};

export const placeBeside = (node: FlowPoint, size: FlowSize): FlowPoint => ({
  x: node.x + size.width + gap.x,
  y: node.y,
});

export const makeRoom = <N extends FlowNode>(
  { nodes, links }: Flow<N>,
  first: string,
  from: number,
  width: number,
): Pick<FlowNode, "id" | "x" | "y">[] => {
  const start = nodes.find(({ id }) => id === first);
  const by = start ? Math.ceil((from + width + gap.x - start.x) / flowStep) * flowStep : 0;
  if (!start || by <= 0) return [];
  const targets = Map.groupBy(links, (link) => link.from);
  const later = new Set([first]);
  for (const id of later) for (const { to } of targets.get(id) ?? []) later.add(to);
  return nodes
    .filter(({ id, x }) => later.has(id) && x >= start.x)
    .map(({ id, x, y }) => ({ id, x: x + by, y }));
};

export const readableStart = (
  whole: FlowBox,
  first: FlowBox,
  room: { width: number; height: number },
): FlowBox => {
  const width = Math.min(whole.right - whole.left, room.width);
  const height = Math.min(whole.bottom - whole.top, room.height);
  const left = Math.max(whole.left, Math.min(first.left, whole.right - width));
  const middle = (first.top + first.bottom - height) / 2;
  const top = Math.max(whole.top, Math.min(middle, whole.bottom - height));
  return { left, top, right: left + width, bottom: top + height };
};
