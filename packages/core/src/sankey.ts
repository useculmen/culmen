import { chartFormatIn, isMissing, numeric, categoryLabel } from "./chart-base.ts";
import { wordLine, wordSize, wordsWidth, wrapWords } from "./chart-words.ts";
import type { ChartCategory, ChartRow, ChartSpot, ChartTableRow } from "./chart.ts";
import { formatMessage } from "./translate.ts";

export interface SankeyOptions {
  data: readonly ChartRow[];
  source: string;
  target: string;
  value: string;
  targetLabel?: string | undefined;
  valueLabel?: string | undefined;
  flowLabel?: string | undefined;
  totalLabel?: string | undefined;
  width: number;
  height: number;
  fontSize?: number | undefined;
  format?: ((value: number) => string) | undefined;
  locale?: string | undefined;
}

export interface SankeyText {
  text: string;
  x: number;
  y: number;
  anchor: "start" | "end";
  isValue: boolean;
}

export interface SankeyNode {
  id: string;
  column: number;
  x: number;
  y: number;
  width: number;
  height: number;
  value: number;
  text: string;
  texts: SankeyText[];
}

export interface SankeyBend {
  x: number;
  y: number;
}

export interface SankeyFlow {
  row: number;
  source: string;
  target: string;
  value: number;
  text: string;
  width: number;
  bends: SankeyBend[];
  path: string;
}

export interface SankeyLayout {
  width: number;
  height: number;
  nodes: SankeyNode[];
  flows: SankeyFlow[];
  stops: ChartCategory[];
  rows: ChartTableRow[];
  columns: string[];
}

export const sankeyRows = 200;

interface Flow {
  row: number;
  source: string;
  target: string;
  value: number;
}

interface Stand {
  id: string | null;
  column: number;
  value: number;
  size: number;
  y: number;
  arriving: Strand[];
  leaving: Strand[];
}

interface Strand {
  from: Stand;
  to: Stand;
  size: number;
  start: number;
  end: number;
}

const nodeWidth = 12;
const nodeGap = 18;
const labelGap = 6;
const rounds = 6;
const reach = 6;

const sumOf = <Item>(items: readonly Item[], valueOf: (item: Item) => number) =>
  items.reduce((total, item) => total + valueOf(item), 0);

const middle = ({ y, size }: Stand) => y + size / 2;

const columnsOf = (flows: readonly Flow[]) => {
  const columns = new Map<string, number>(
    flows.flatMap(({ source, target }) => [
      [source, 0],
      [target, 0],
    ]),
  );
  for (let pass = 0, isSettled = false; !isSettled; pass += 1) {
    if (pass > columns.size)
      throw new RangeError("A flow diagram cannot hold flows that lead back to where they began.");
    isSettled = true;
    for (const { source, target } of flows) {
      const next = columns.get(source)! + 1;
      if (columns.get(target)! >= next) continue;
      columns.set(target, next);
      isSettled = false;
    }
  }
  return columns;
};

const standsFor = (flows: readonly Flow[]) => {
  const places = columnsOf(flows);
  const columns: Stand[][] = Array.from({ length: Math.max(0, ...places.values()) + 1 }, () => []);
  const stand = (id: string | null, column: number): Stand => {
    const made = { id, column, value: 0, size: 0, y: 0, arriving: [], leaving: [] };
    columns[column]!.push(made);
    return made;
  };
  const nodes = new Map([...places].map(([id, column]) => [id, stand(id, column)]));
  const strands = flows.map(({ source, target, value }) => {
    const [first, last] = [nodes.get(source)!, nodes.get(target)!];
    const between = Array.from({ length: last.column - first.column - 1 }, (_, step) =>
      stand(null, first.column + 1 + step),
    );
    const path = [first, ...between, last];
    return path.slice(1).map((to, index) => {
      const from = path[index]!;
      const strand = { from, to, size: value, start: 0, end: 0 };
      from.leaving.push(strand);
      to.arriving.push(strand);
      return strand;
    });
  });
  for (const made of columns.flat())
    made.value = Math.max(
      sumOf(made.arriving, ({ size }) => size),
      sumOf(made.leaving, ({ size }) => size),
    );
  return { columns, nodes, strands };
};

const spread = (column: Stand[], height: number, space: number) => {
  column.sort((a, b) => middle(a) - middle(b));
  let edge = 0;
  for (const stand of column) {
    stand.y = Math.max(stand.y, edge);
    edge = stand.y + stand.size + space;
  }
  edge = height;
  for (const stand of column.toReversed()) {
    stand.y = Math.max(Math.min(stand.y, edge - stand.size), 0);
    edge = stand.y - space;
  }
};

const pull = (column: readonly Stand[], side: "arriving" | "leaving", end: "from" | "to") => {
  for (const stand of column) {
    const strands = stand[side];
    if (strands.length === 0) continue;
    const total = sumOf(strands, ({ size }) => size);
    stand.y =
      sumOf(strands, (strand) => middle(strand[end]) * (strand.size / total)) - stand.size / 2;
  }
};

const arrange = (columns: Stand[][], height: number) => {
  const most = Math.max(...columns.map(({ length }) => length));
  const space = Math.min(nodeGap, height / 2 / Math.max(most - 1, 1));
  const scale = Math.min(
    ...columns.map(
      (column) => (height - space * (column.length - 1)) / sumOf(column, ({ value }) => value),
    ),
  );
  for (const column of columns) {
    let y = (height - sumOf(column, ({ value }) => value * scale + space) + space) / 2;
    for (const stand of column) {
      stand.size = stand.value * scale;
      for (const strand of stand.leaving) strand.size *= scale;
      stand.y = y;
      y += stand.size + space;
    }
  }
  for (let round = 0; round < rounds; round += 1) {
    for (const column of columns.slice(1)) {
      pull(column, "arriving", "from");
      spread(column, height, space);
    }
    for (const column of columns.slice(0, -1).toReversed()) {
      pull(column, "leaving", "to");
      spread(column, height, space);
    }
  }
  for (const stand of columns.flat()) {
    let [start, end] = [stand.y, stand.y];
    for (const strand of stand.leaving.toSorted((a, b) => middle(a.to) - middle(b.to))) {
      strand.start = start + strand.size / 2;
      start += strand.size;
    }
    for (const strand of stand.arriving.toSorted((a, b) => middle(a.from) - middle(b.from))) {
      strand.end = end + strand.size / 2;
      end += strand.size;
    }
  }
};

const edgeOf = (bends: readonly SankeyBend[], shift: number) =>
  bends.slice(1).map(({ x, y }, index) => {
    const from = bends[index]!;
    const half = (from.x + x) / 2;
    return index % 2 === 1
      ? `L${x},${y + shift}`
      : `C${half},${from.y + shift} ${half},${y + shift} ${x},${y + shift}`;
  });

const ribbon = (bends: readonly SankeyBend[], width: number) => {
  const half = Math.max(width, 1) / 2;
  const back = bends.toReversed();
  const [first, last] = [bends[0]!, back[0]!];
  return `M${first.x},${first.y - half}${edgeOf(bends, -half).join("")}L${last.x},${last.y + half}${edgeOf(back, half).join("")}Z`;
};

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const meets = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

interface Plot {
  step: number;
  thickness: number;
  last: number;
  height: number;
  scale: number;
}

const label = (nodes: readonly SankeyNode[], { step, thickness, last, height, scale }: Plot) => {
  const room = step - thickness - 2 * labelGap;
  const line = wordLine * scale;
  const placed = new Map<SankeyNode, { names: string[]; isAfter: boolean; box: Box }>();
  const boxOf = (node: SankeyNode, lines: readonly string[], isAfter: boolean): Box => {
    const width = Math.max(...lines.map(wordsWidth)) * scale + labelGap;
    const tall = lines.length * line;
    const top = Math.max(Math.min(node.y + (node.height - tall) / 2, height - tall), 0);
    const left = isAfter ? node.x + thickness : node.x - width;
    return { left, right: left + width, top, bottom: top + tall };
  };
  const isFree = (node: SankeyNode, box: Box) =>
    box.bottom <= Math.max(height, line) &&
    [...placed].every(([other, { box: taken }]) => other === node || !meets(box, taken));
  const bySize = nodes.toSorted((a, b) => b.value - a.value);
  for (const node of bySize) {
    const lines = wrapWords(node.id, room / scale);
    if (!lines) continue;
    const narrow = wrapWords(node.id, Math.max(...node.id.split(/\s+/).map(wordsWidth)))!;
    const sides = [node.column < last, node.column === last].filter((isAfter) =>
      isAfter ? node.column < last : node.column > 0,
    );
    const found = sides
      .flatMap((isAfter) =>
        [lines, narrow].map((names) => ({ names, isAfter, box: boxOf(node, names, isAfter) })),
      )
      .find(({ box }) => isFree(node, box));
    if (found) placed.set(node, found);
  }
  for (const node of bySize) {
    const name = placed.get(node);
    if (!name || wordsWidth(node.text) * scale > room) continue;
    const box = boxOf(node, [...name.names, node.text], name.isAfter);
    if (isFree(node, box)) placed.set(node, { ...name, box });
  }
  for (const [node, { names, isAfter, box }] of placed) {
    const hasValue = box.bottom - box.top > (names.length + 0.5) * line;
    node.texts = [...names, ...(hasValue ? [node.text] : [])].map((text, index) => ({
      text,
      x: isAfter ? node.x + thickness + labelGap : node.x - labelGap,
      y: box.top + (wordSize + index * wordLine) * scale,
      anchor: isAfter ? "start" : "end",
      isValue: index === names.length,
    }));
  }
};

export function sankeyLayout(options: SankeyOptions): SankeyLayout {
  const { data, source, target, value: field, width, height } = options;
  const {
    targetLabel = target,
    valueLabel = field,
    format = chartFormatIn(options.locale),
  } = options;
  const { flowLabel = "{source} to {target}", totalLabel = "{name} in total" } = options;
  const { fontSize = wordSize } = options;
  if (data.length > sankeyRows)
    throw new RangeError(
      `A flow diagram shows at most ${sankeyRows} flows. Fold the smallest into an Other flow.`,
    );
  const items = data.map((row, index) => ({
    row: index,
    source: categoryLabel(row, source),
    target: categoryLabel(row, target),
    value: numeric(row, field),
    text: isMissing(row, field) ? "" : format(numeric(row, field)),
  }));
  const given = items.filter((item) => item.value > 0 && item.source && item.target);
  const { columns, nodes: stands, strands } = standsFor(given);
  const isDrawn = width > nodeWidth && height > 0 && given.length > 0;
  if (isDrawn) arrange(columns, height);
  const last = columns.length - 1;
  const thickness = Math.min(nodeWidth, width / (2 * last + 1));
  const step = last > 0 && isDrawn ? (width - thickness) / last : 0;
  const nodes = [...stands].map(([id, { column, value, size, y }]): SankeyNode => ({
    id,
    column,
    x: column * step,
    y,
    width: thickness,
    height: size,
    value,
    text: format(value),
    texts: [],
  }));
  if (isDrawn) label(nodes, { step, thickness, last, height, scale: fontSize / wordSize });
  const flows = given
    .map((flow, index): SankeyFlow => {
      const bends = strands[index]!.flatMap(({ from, to, start, end }) => [
        { x: from.column * step + thickness, y: start },
        { x: to.column * step, y: end },
      ]);
      const size = strands[index]![0]!.size;
      return { ...flow, width: size, bends, path: isDrawn ? ribbon(bends, size) : "" };
    })
    .toSorted(
      (a, b) =>
        stands.get(a.source)!.column - stands.get(b.source)!.column ||
        a.bends[0]!.y - b.bends[0]!.y ||
        a.row - b.row,
    );
  const tableRow = (item: (typeof items)[number]): ChartTableRow => ({
    row: item.row,
    label: item.source,
    values: [
      { key: target, label: targetLabel, slot: 0, value: 0, text: item.target },
      { key: field, label: valueLabel, slot: 1, value: item.value, text: item.text },
    ],
  });
  const totalOf = (name: string) => {
    const { value } = stands.get(name)!;
    const words = formatMessage(totalLabel, { name });
    return { key: name, label: words, slot: 0, value, text: format(value) };
  };
  const stops = flows.map((flow): ChartCategory => {
    const [from, to] = flow.bends as [SankeyBend, SankeyBend];
    const x = (from.x + to.x) / 2;
    return {
      row: flow.row,
      label: formatMessage(flowLabel, { source: flow.source, target: flow.target }),
      x,
      y: (from.y + to.y) / 2,
      start: x,
      end: x,
      values: [
        { key: field, label: valueLabel, slot: 1, value: flow.value, text: items[flow.row]!.text },
        totalOf(flow.source),
        totalOf(flow.target),
      ],
    };
  });
  const shown = new Set(given.map(({ row }) => row));
  return {
    width,
    height,
    nodes,
    flows,
    stops,
    rows: [
      ...flows.map(({ row }) => tableRow(items[row]!)),
      ...items.filter(({ row }) => !shown.has(row)).map(tableRow),
    ],
    columns: [targetLabel, valueLabel],
  };
}

const heightAt = (from: SankeyBend, to: SankeyBend, x: number) => {
  let [low, high] = [0, 1];
  const share = (x - from.x) / (to.x - from.x);
  for (let halving = 0; halving < 20; halving += 1) {
    const t = (low + high) / 2;
    if (1.5 * t * (1 - t) + t ** 3 < share) low = t;
    else high = t;
  }
  return from.y + (to.y - from.y) * (3 * low ** 2 - 2 * low ** 3);
};

export const sankeySpot = (
  { flows }: SankeyLayout,
  x: number,
  y: number,
): ChartSpot | undefined => {
  let nearest: ChartSpot | undefined;
  let least = reach;
  for (const [index, { bends, width }] of flows.entries()) {
    const [first, final] = [bends[0]!, bends.at(-1)!];
    if (x < first.x - nodeWidth || x > final.x + nodeWidth) continue;
    const at = Math.max(first.x, Math.min(x, final.x));
    const next = Math.max(
      bends.findIndex((bend) => bend.x >= at),
      1,
    );
    const [from, to] = [bends[next - 1]!, bends[next]!];
    const distance = Math.max(Math.abs(heightAt(from, to, at) - y) - width / 2, 0);
    if (distance >= least) continue;
    least = distance;
    nearest = { index, at: 0 };
  }
  return nearest;
};
