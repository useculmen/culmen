import { categoryLabel, defaultChartFormat, gap, isMissing, numeric } from "./chart-base.ts";
import { wordLine, wordSize, wordsWidth, wrapWords } from "./chart-words.ts";
import {
  chartSlots,
  type ChartCategory,
  type ChartRow,
  type ChartSpot,
  type ChartTableRow,
} from "./chart.ts";

export interface TreemapOptions {
  data: readonly ChartRow[];
  x: string;
  value: string;
  valueLabel?: string | undefined;
  group?: string | undefined;
  groupLabel?: string | undefined;
  shareLabel?: string | undefined;
  locale?: string | undefined;
  width: number;
  height: number;
  fontSize?: number | undefined;
  format?: ((value: number) => string) | undefined;
}

export interface TreemapBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TreemapText {
  text: string;
  x: number;
  y: number;
  isValue: boolean;
}

export interface TreemapCell extends TreemapBox {
  row: number;
  label: string;
  group: string | null;
  slot: number;
  value: number;
  text: string;
  share: string;
  tile: TreemapBox;
  texts: TreemapText[];
}

export interface TreemapGroup {
  label: string;
  slot: number;
  value: number;
  text: string;
}

export interface TreemapLayout {
  width: number;
  height: number;
  groups: TreemapGroup[];
  cells: TreemapCell[];
  stops: ChartCategory[];
  rows: ChartTableRow[];
  columns: string[];
}

export const treemapRows = 200;

const groupGap = 3;
const padding = 5;
const ascent = 12;

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

const bySize = (a: { value: number }, b: { value: number }) => b.value - a.value;

const worstRatio = (areas: readonly number[], side: number) => {
  const depth = sum(areas) / side;
  return Math.max(...areas.map((area) => Math.max(area / depth ** 2, depth ** 2 / area)));
};

export const fillBox = (values: readonly number[], box: TreemapBox): TreemapBox[] => {
  const perValue = (box.width * box.height) / sum(values);
  const areas = values.map((value) => value * perValue);
  const boxes: TreemapBox[] = [];
  let { x, y, width, height } = box;
  while (boxes.length < areas.length) {
    const side = Math.min(width, height);
    let strip = [areas[boxes.length]!];
    for (const area of areas.slice(boxes.length + 1)) {
      const longer = [...strip, area];
      if (worstRatio(longer, side) > worstRatio(strip, side)) break;
      strip = longer;
    }
    const isUpright = width >= height;
    const isLast = boxes.length + strip.length === areas.length;
    const depth = isLast ? Math.max(width, height) : sum(strip) / side;
    let along = 0;
    for (const area of strip) {
      const length = (side * area) / sum(strip);
      boxes.push(
        isUpright
          ? { x, y: y + along, width: depth, height: length }
          : { x: x + along, y, width: length, height: depth },
      );
      along += length;
    }
    if (isUpright) [x, width] = [x + depth, Math.max(width - depth, 0)];
    else [y, height] = [y + depth, Math.max(height - depth, 0)];
  }
  return boxes;
};

const near = (a: number, b: number) => Math.abs(a - b) < 0.01;

const inset = (at: number, side: number, groupAt: number, plotAt: number) =>
  near(at, plotAt) ? 0 : Math.min((near(at, groupAt) ? groupGap : gap) / 2, side / 4);

const tileIn = (cell: TreemapBox, group: TreemapBox, plot: TreemapBox): TreemapBox => {
  const left = inset(cell.x, cell.width, group.x, plot.x);
  const top = inset(cell.y, cell.height, group.y, plot.y);
  const right = cell.x + cell.width;
  const bottom = cell.y + cell.height;
  return {
    x: cell.x + left,
    y: cell.y + top,
    width: cell.width - left - inset(right, cell.width, group.x + group.width, plot.x + plot.width),
    height:
      cell.height - top - inset(bottom, cell.height, group.y + group.height, plot.y + plot.height),
  };
};

const textsIn = (
  { x, y, width, height }: TreemapBox,
  label: string,
  text: string,
  scale: number,
) => {
  const room = (width - padding - 3) / scale;
  const lines = wrapWords(label, room);
  if (!lines) return [];
  const fits = (count: number) => count * wordLine * scale + padding <= height;
  if (!fits(lines.length)) return [];
  const all = wordsWidth(text) <= room && fits(lines.length + 1) ? [...lines, text] : lines;
  return all.map((line, index): TreemapText => ({
    text: line,
    x: x + padding,
    y: y + padding - 2 + (ascent + index * wordLine) * scale,
    isValue: index === lines.length,
  }));
};

export function treemapLayout(options: TreemapOptions): TreemapLayout {
  const { data, x, value: field, group: groupField, width, height } = options;
  const { valueLabel = field, groupLabel = groupField ?? "", shareLabel = "" } = options;
  const { format = defaultChartFormat, locale, fontSize = wordSize } = options;
  if (data.length > treemapRows)
    throw new RangeError(
      `A treemap shows at most ${treemapRows} rows. Fold the smallest into an Other row.`,
    );
  const names = [
    ...new Set(data.map((row) => (groupField === undefined ? "" : categoryLabel(row, groupField)))),
  ];
  if (names.length > chartSlots)
    throw new RangeError(
      `A treemap shows at most ${chartSlots} groups. Fold the rest into an Other group.`,
    );
  const shares = new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 1,
    maximumSignificantDigits: 1,
    roundingPriority: "morePrecision",
  });
  const items = data.map((row, index) => ({
    row: index,
    label: categoryLabel(row, x),
    slot: groupField === undefined ? 1 : names.indexOf(categoryLabel(row, groupField)) + 1,
    value: numeric(row, field),
    text: isMissing(row, field) ? "" : format(numeric(row, field)),
  }));
  const total = sum(items.map(({ value }) => Math.max(value, 0)));
  const groups = names
    .map((label, index) => {
      const inside = items.filter(({ slot, value }) => slot === index + 1 && value > 0);
      return {
        label,
        slot: index + 1,
        value: sum(inside.map(({ value }) => value)),
        inside: inside.toSorted(bySize),
      };
    })
    .filter(({ value }) => value > 0)
    .toSorted(bySize);
  const plot = { x: 0, y: 0, width, height };
  const isDrawn = width > 0 && height > 0;
  const boxesIn = (values: readonly { value: number }[], box: TreemapBox) =>
    isDrawn
      ? fillBox(
          values.map(({ value }) => value),
          box,
        )
      : values.map(() => ({ x: 0, y: 0, width: 0, height: 0 }));
  const places = boxesIn(groups, plot);
  const cells = groups.flatMap(({ label: group, inside }, at) => {
    const place = places[at]!;
    const boxes = boxesIn(inside, place);
    return inside.map((item, index): TreemapCell => {
      const tile = tileIn(boxes[index]!, place, plot);
      return {
        ...item,
        ...boxes[index]!,
        group: groupField === undefined ? null : group,
        share: shares.format(item.value / total),
        tile,
        texts: textsIn(tile, item.label, item.text, fontSize / wordSize),
      };
    });
  });
  const tableRow = ({ row, label, slot, value, text }: (typeof items)[number], share = "") => ({
    row,
    label,
    values: [
      { key: field, label: valueLabel, slot, value, text },
      { key: "share", label: shareLabel, slot: 0, value: Math.max(value, 0), text: share },
      ...(groupField === undefined
        ? []
        : [
            {
              key: groupField,
              label: groupLabel,
              slot: 0,
              value: slot,
              text: names[slot - 1]!,
            },
          ]),
    ],
  });
  const stops = cells.map((cell) => {
    const center = cell.x + cell.width / 2;
    return { ...tableRow(cell, cell.share), x: center, y: cell.y, start: center, end: center };
  });
  return {
    width,
    height,
    groups: groups.map(({ label, slot, value }) => ({ label, slot, value, text: format(value) })),
    cells,
    stops,
    rows: [...stops, ...items.filter(({ value }) => value <= 0).map((item) => tableRow(item))],
    columns: [valueLabel, shareLabel, ...(groupField === undefined ? [] : [groupLabel])],
  };
}

export const treemapSpot = (
  { cells }: TreemapLayout,
  x: number,
  y: number,
): ChartSpot | undefined => {
  const index = cells.findIndex(
    (cell) => x >= cell.x && x <= cell.x + cell.width && y >= cell.y && y <= cell.y + cell.height,
  );
  return index < 0 ? undefined : { index, at: 0 };
};
