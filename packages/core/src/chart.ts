import { scaleBand, scaleLinear, scalePoint } from "d3-scale";
import { area, curveMonotoneX, line, stack, stackOffsetDiverging } from "d3-shape";

export const chartKinds = ["bar", "line", "area"] as const;

export type ChartKind = (typeof chartKinds)[number];

export const chartSlots = 6;

export interface ChartSeries {
  key: string;
  label: string;
}

export type ChartRow = Readonly<Record<string, unknown>>;

export interface ChartOptions {
  kind: ChartKind;
  data: readonly ChartRow[];
  x: string;
  series: readonly ChartSeries[];
  stacked?: boolean;
  width: number;
  height: number;
  format?: (value: number) => string;
}

export interface ChartBar {
  path: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ChartPoint {
  x: number;
  y: number;
}

export interface ChartSeriesLayout extends ChartSeries {
  slot: number;
  line: string | null;
  area: string | null;
  bars: ChartBar[];
  points: ChartPoint[];
}

export interface ChartCategory {
  label: string;
  x: number;
  start: number;
  end: number;
  values: { key: string; label: string; slot: number; value: number; text: string }[];
}

export interface ChartTick {
  label: string;
  position: number;
}

export interface ChartLayout {
  width: number;
  height: number;
  plot: { left: number; top: number; right: number; bottom: number };
  baseline: number;
  xTicks: ChartTick[];
  yTicks: ChartTick[];
  series: ChartSeriesLayout[];
  categories: ChartCategory[];
}

const margin = { top: 8, right: 8, bottom: 28, left: 48 };
const radius = 4;
const gap = 2;

export const defaultChartFormat = (value: number) =>
  new Intl.NumberFormat(undefined, { notation: "compact" }).format(value);

const numeric = (row: ChartRow, key: string) => {
  const value = Number(row[key]);
  return Number.isFinite(value) ? value : 0;
};

const barPath = (x: number, top: number, width: number, bottom: number, rounded: boolean) => {
  const height = Math.max(bottom - top, 0);
  const r = rounded ? Math.min(radius, width / 2, height) : 0;
  return `M${x},${bottom}V${top + r}${r ? `Q${x},${top} ${x + r},${top}` : ""}H${x + width - r}${
    r ? `Q${x + width},${top} ${x + width},${top + r}` : ""
  }V${bottom}Z`;
};

export function chartLayout(options: ChartOptions): ChartLayout {
  if (options.series.length > chartSlots)
    throw new RangeError(
      `A chart shows at most ${chartSlots} series. Fold the rest into an Other series or use small multiples.`,
    );
  const format = options.format ?? defaultChartFormat;
  const plot = {
    left: margin.left,
    top: margin.top,
    right: Math.max(options.width - margin.right, margin.left + 1),
    bottom: Math.max(options.height - margin.bottom, margin.top + 1),
  };
  const labels = options.data.map((row) => String(row[options.x]));
  const keys = options.series.map((series) => series.key);
  const stacked = (options.stacked ?? false) && options.kind !== "line";
  const layers = stack<ChartRow>().keys(keys).value(numeric).offset(stackOffsetDiverging)(
    options.data as ChartRow[],
  );
  const values = stacked
    ? layers.flatMap((layer) => layer.flatMap(([low, high]) => [low, high]))
    : options.data.flatMap((row) => keys.map((key) => numeric(row, key)));
  const y = scaleLinear()
    .domain([Math.min(0, ...values), Math.max(0, ...values)])
    .nice(5)
    .range([plot.bottom, plot.top]);
  const baseline = y(0);
  const band = scaleBand<string>()
    .domain(labels)
    .range([plot.left, plot.right])
    .paddingInner(0.2)
    .paddingOuter(0.1);
  const point = scalePoint<string>().domain(labels).range([plot.left, plot.right]).padding(0.5);
  const center = (label: string) =>
    options.kind === "bar" ? band(label)! + band.bandwidth() / 2 : point(label)!;
  const inner = scaleBand<string>().domain(keys).range([0, band.bandwidth()]).paddingInner(0.1);
  const step = labels.length > 1 ? point(labels[1]!)! - point(labels[0]!)! : plot.right - plot.left;

  const series = options.series.map((entry, index): ChartSeriesLayout => {
    const layer = layers[index]!;
    const top = (row: number) =>
      stacked ? y(layer[row]![1]) : y(numeric(options.data[row]!, entry.key));
    const bottom = (row: number) => (stacked ? y(layer[row]![0]) : baseline);
    const points = labels.map((label, row) => ({ x: center(label), y: top(row) }));
    const bars =
      options.kind === "bar"
        ? labels.map((label, row) => {
            const x = stacked ? band(label)! : band(label)! + inner(entry.key)!;
            const width = stacked ? band.bandwidth() : inner.bandwidth();
            const high = Math.min(top(row), bottom(row));
            const low = Math.max(top(row), bottom(row));
            const outermost = !stacked || index === layers.length - 1;
            const inset = stacked && index > 0 ? gap : 0;
            return {
              path: barPath(x, high, width, low - inset, outermost && top(row) < bottom(row)),
              x,
              y: high,
              width,
              height: Math.max(low - inset - high, 0),
            };
          })
        : [];
    const trace = line<ChartPoint>()
      .x((p) => p.x)
      .y((p) => p.y)
      .curve(curveMonotoneX);
    const fill = area<number>()
      .x((row) => points[row]!.x)
      .y0(bottom)
      .y1(top)
      .curve(curveMonotoneX);
    return {
      ...entry,
      slot: index + 1,
      line: options.kind === "bar" ? null : trace(points),
      area: options.kind === "area" ? fill(labels.map((_, row) => row)) : null,
      bars,
      points,
    };
  });

  const half = (options.kind === "bar" ? band.step() : step) / 2;
  const categories = labels.map((label, row) => ({
    label,
    x: center(label),
    start: Math.max(center(label) - half, plot.left),
    end: Math.min(center(label) + half, plot.right),
    values: options.series.map((entry, index) => {
      const value = numeric(options.data[row]!, entry.key);
      return { key: entry.key, label: entry.label, slot: index + 1, value, text: format(value) };
    }),
  }));

  const every = Math.max(
    1,
    Math.ceil(labels.length / Math.max(1, Math.floor((plot.right - plot.left) / 64))),
  );
  return {
    width: options.width,
    height: options.height,
    plot,
    baseline,
    xTicks: categories
      .filter((_, row) => row % every === 0)
      .map((category) => ({ label: category.label, position: category.x })),
    yTicks: y.ticks(5).map((value) => ({ label: format(value), position: y(value) })),
    series,
    categories,
  };
}

export const nearestCategory = (layout: ChartLayout, x: number) => {
  let nearest = 0;
  for (const [index, category] of layout.categories.entries())
    if (Math.abs(category.x - x) < Math.abs(layout.categories[nearest]!.x - x)) nearest = index;
  return nearest;
};

export const describeCategory = (category: ChartCategory) =>
  `${category.label}: ${category.values.map((value) => `${value.label} ${value.text}`).join(", ")}`;

export const chartSummary = (kind: ChartKind, series: readonly ChartSeries[], labels: string[]) => {
  const names = new Intl.ListFormat(undefined, { type: "conjunction" }).format(
    series.map((entry) => entry.label),
  );
  const range = labels.length > 1 ? `, ${labels[0]} to ${labels.at(-1)}` : "";
  return `${kind[0]!.toUpperCase()}${kind.slice(1)} chart of ${names}${range}.`;
};
