import { arc, area, curveMonotoneX, line, pie, stack, stackOffsetDiverging } from "d3-shape";
import {
  barPath,
  chartRows,
  chartFormatIn,
  defaultChartFormat,
  gap,
  isMissing,
  margin,
  numeric,
  plainLayout,
  radius,
  targetLines,
} from "./chart-base.ts";
import type { chartMessages } from "./messages/chart.ts";
import type { TranslateGroup } from "./translate.ts";
import { bandScale, linearScale, niceSpan, ticksIn, type Span } from "./chart-scale.ts";

export { defaultChartFormat };

export const chartKinds = [
  "bar",
  "line",
  "area",
  "pie",
  "donut",
  "radar",
  "radial",
  "scatter",
  "waterfall",
] as const;

export type ChartKind = (typeof chartKinds)[number];

export const chartSlots = 6;

export const chartMarks = ["area", "bar", "line"] as const;

export type ChartMark = (typeof chartMarks)[number];

export type ChartTone = "up" | "down" | "total";

export type ChartAxis = "start" | "end";

export interface ChartSeries {
  key: string;
  label: string;
  kind?: ChartMark;
  axis?: ChartAxis;
  format?: (value: number) => string;
}

export interface ChartTarget {
  label: string;
  value: number;
  axis?: ChartAxis;
}

export interface ChartRange {
  from: string | number;
  to: string | number;
}

export type ChartRow = Readonly<Record<string, unknown>>;

export interface ChartOptions {
  kind: ChartKind;
  data: readonly ChartRow[];
  x: string;
  xLabel?: string;
  series: readonly ChartSeries[];
  bubble?: string | undefined;
  bubbleLabel?: string | undefined;
  bubbleMax?: number | undefined;
  total?: string | undefined;
  totalLabel?: string | undefined;
  targets?: readonly ChartTarget[];
  stacked?: boolean;
  width: number;
  height: number;
  format?: (value: number) => string;
  locale?: string | undefined;
}

export interface ChartBar {
  path: string;
  x: number;
  y: number;
  width: number;
  height: number;
  tone?: ChartTone;
}

export interface ChartLink {
  x1: number;
  x2: number;
  y: number;
}

export interface ChartPoint {
  x: number;
  y: number;
}

export interface ChartBubble extends ChartPoint {
  index: number;
  r: number;
}

export interface ChartSeriesLayout extends ChartSeries {
  slot: number;
  line: string | null;
  area: string | null;
  bars: ChartBar[];
  points: ChartPoint[];
  dots: ChartPoint[];
  bubbles: ChartBubble[];
}

export interface ChartTableRow {
  row: number;
  label: string;
  values: {
    key: string;
    label: string;
    slot: number;
    value: number;
    text: string;
    tone?: ChartTone;
  }[];
}

export interface ChartCategory extends ChartTableRow {
  x: number;
  y: number;
  start: number;
  end: number;
}

export interface ChartTick {
  label: string;
  position: number;
}

export interface ChartTargetLine extends ChartTick {
  labelX: number;
  labelY: number;
  anchor: "start" | "end";
}

export interface ChartSlice {
  label: string;
  slot: number;
  path: string;
  track: string | null;
  x: number;
  y: number;
}

export interface ChartSpoke {
  label: string;
  x: number;
  y: number;
  labelX: number;
  labelY: number;
  anchor: "start" | "middle" | "end";
}

export interface ChartLayout {
  width: number;
  height: number;
  center: ChartPoint;
  slices: ChartSlice[];
  rings: string[];
  spokes: ChartSpoke[];
  plot: { left: number; top: number; right: number; bottom: number };
  baseline: number;
  xTicks: ChartTick[];
  xTitle: string;
  yTicks: ChartTick[];
  endTicks: ChartTick[];
  targets: ChartTargetLine[];
  links: ChartLink[];
  series: ChartSeriesLayout[];
  categories: ChartCategory[];
  rows: ChartTableRow[];
  columns: string[];
}

export type ChartLayoutFor = (options: ChartOptions) => ChartLayout;

export interface ChartSpot {
  index: number;
  at: number;
}

export const isRoundChart = (kind: ChartKind) =>
  kind === "pie" || kind === "donut" || kind === "radial";

export const isZoomableChart = (kind: ChartKind) =>
  kind === "scatter" || (chartMarks as readonly string[]).includes(kind);

const sweep = 1.5 * Math.PI;

const polygon = (points: readonly ChartPoint[]) =>
  points.length ? `M${points.map((p) => `${p.x},${p.y}`).join("L")}Z` : "";

function radialSlices(
  options: ChartOptions,
  series: ChartSeries,
  outer: number,
  { center, rows }: ChartLayout,
): ChartSlice[] {
  const values = options.data.map((row) => Math.max(numeric(row, series.key), 0));
  const max = Math.max(...values, 0) || 1;
  const band = (outer * 0.7) / Math.max(options.data.length, 1);
  return options.data.map((row, index) => {
    const ring = arc<{ startAngle: number; endAngle: number }>()
      .innerRadius(Math.max(outer - (index + 1) * band + gap, 0))
      .outerRadius(outer - index * band)
      .cornerRadius(Math.max(Math.min(radius, (band - gap) / 2), 0));
    const value = { startAngle: 0, endAngle: (sweep * values[index]!) / max };
    const [x, y] = ring.centroid(value);
    return {
      label: rows[index]!.label,
      slot: index + 1,
      path: ring(value) ?? "",
      track: ring({ startAngle: 0, endAngle: sweep }) ?? "",
      x: center.x + x,
      y: center.y + y,
    };
  });
}

function radarLayout(options: ChartOptions): ChartLayout {
  const plain = plainLayout(options, chartRows(options));
  const { center, rows } = plain;
  const reach = Math.max(Math.min(options.width / 2 - 64, options.height / 2 - 20), 0);
  const values = options.data.flatMap((row) =>
    options.series.map((entry) => Math.max(numeric(row, entry.key), 0)),
  );
  const span = niceSpan([0, Math.max(0, ...values)], 4);
  const scale = linearScale(span, [0, reach]);
  const angle = (index: number) => (index / Math.max(rows.length, 1)) * 2 * Math.PI - Math.PI / 2;
  const at = (index: number, distance: number) => ({
    x: center.x + Math.cos(angle(index)) * distance,
    y: center.y + Math.sin(angle(index)) * distance,
  });
  const spokes = rows.map(({ label }, index): ChartSpoke => {
    const end = at(index, reach);
    const text = at(index, reach + 12);
    const cos = Math.cos(angle(index));
    return {
      label,
      x: end.x,
      y: end.y,
      labelX: text.x,
      labelY: text.y,
      anchor: Math.abs(cos) < 0.1 ? "middle" : cos > 0 ? "start" : "end",
    };
  });
  const series = options.series.map((entry, index): ChartSeriesLayout => {
    const points = rows.map((_, row) =>
      at(row, scale(Math.max(numeric(options.data[row]!, entry.key), 0))),
    );
    const path = polygon(points);
    return {
      ...entry,
      slot: index + 1,
      line: path,
      area: path,
      bars: [],
      points,
      dots: [],
      bubbles: [],
    };
  });
  const categories = spokes.map(({ x, y }, row) => ({ ...rows[row]!, x, y, start: x, end: x }));
  return {
    ...plain,
    rings: ticksIn(span, 4)
      .filter((value) => value > 0)
      .map((value) => polygon(rows.map((_, index) => at(index, scale(value))))),
    spokes,
    series,
    categories,
    rows: categories,
  };
}

function roundLayout(options: ChartOptions): ChartLayout {
  if (options.series.length !== 1)
    throw new RangeError("A pie, donut or radial chart shows exactly one series.");
  if (options.data.length > chartSlots)
    throw new RangeError(
      `A pie, donut or radial chart shows at most ${chartSlots} categories. Fold the rest into an Other category.`,
    );
  const [series] = options.series as [ChartSeries];
  const outer = Math.max(Math.min(options.width, options.height) / 2 - margin.top, 0);
  const inner = options.kind === "donut" ? outer * 0.6 : 0;
  const plain = plainLayout(options, chartRows(options));
  const { center } = plain;
  const shape = arc<{ startAngle: number; endAngle: number; padAngle: number }>()
    .innerRadius(inner)
    .outerRadius(outer)
    .cornerRadius(radius)
    .padRadius(outer);
  const arcs = pie<ChartRow>()
    .value((row) => Math.max(numeric(row, series.key), 0))
    .sortValues(null)
    .padAngle(outer > 0 ? gap / outer : 0)(options.data as ChartRow[]);
  const slices =
    options.kind === "radial"
      ? radialSlices(options, series, outer, plain)
      : arcs.map((slice, index) => {
          const [x, y] = shape.centroid(slice);
          return {
            label: plain.rows[index]!.label,
            slot: index + 1,
            path: shape(slice) ?? "",
            track: null,
            x: center.x + x,
            y: center.y + y,
          };
        });
  const categories = slices.map(({ slot, x, y }, index) => {
    const row = plain.rows[index]!;
    return { ...row, x, y, start: x, end: x, values: [{ ...row.values[0]!, slot }] };
  });
  return { ...plain, slices, categories, rows: categories };
}

const chartAxes = ["start", "end"] as const;

export const usesTwoAxes = (series: readonly ChartSeries[]) =>
  series.some(({ axis }) => axis === "end") && series.some(({ axis }) => axis !== "end");

const exact = (value: number) => Number(value.toPrecision(12));

const alignZero = (domains: readonly Span[]): Span[] => {
  const spans = domains.map(([low, high]) => high - low || 1);
  const below = Math.max(...domains.map(([low], at) => -low / spans[at]!));
  const above = Math.max(...domains.map(([, high], at) => high / spans[at]!));
  return spans.map((span) => [exact(-below * span), exact(above * span)]);
};

const loadedLayouts: Partial<Record<ChartKind, () => Promise<ChartLayoutFor>>> = {
  scatter: () => import("./chart-scatter.ts").then(({ scatterLayout }) => scatterLayout),
  waterfall: () => import("./chart-waterfall.ts").then(({ waterfallLayout }) => waterfallLayout),
};

export const loadChartLayout = (kind: ChartKind) => loadedLayouts[kind]?.();

const waitingLayout = (options: ChartOptions): ChartLayout => {
  const rows = chartRows(options);
  return {
    ...plainLayout({ ...options, width: 0, height: 0 }, rows),
    categories: rows.map((row) => ({ ...row, x: 0, y: 0, start: 0, end: 0 })),
  };
};

export function chartLayout(options: ChartOptions): ChartLayout {
  if (options.series.length > chartSlots)
    throw new RangeError(
      `A chart shows at most ${chartSlots} series. Fold the rest into an Other series or use small multiples.`,
    );
  const { format = chartFormatIn(options.locale) } = options;
  if (loadedLayouts[options.kind]) return waitingLayout(options);
  if (isRoundChart(options.kind)) return roundLayout(options);
  if (options.kind === "radar") return radarLayout(options);
  const hasTwoAxes = usesTwoAxes(options.series);
  const axisOf = ({ axis = "start" }: { axis?: ChartAxis }) => (hasTwoAxes ? axis : "start");
  const markOf = (entry: ChartSeries) => entry.kind ?? (options.kind as ChartMark);
  const isStacked = (entry: ChartSeries) => (options.stacked ?? false) && markOf(entry) !== "line";
  const plot = {
    left: margin.left,
    top: margin.top,
    right: Math.max(options.width - (hasTwoAxes ? margin.left : margin.right), margin.left + 1),
    bottom: Math.max(options.height - margin.bottom, margin.top + 1),
  };
  const table = chartRows(options);
  const labels = table.map(({ label }) => label);
  const rows = [...options.data.keys()];
  const layers = new Map(
    [
      ...Map.groupBy(
        options.series.filter(isStacked),
        (entry) => `${axisOf(entry)} ${markOf(entry)}`,
      ),
    ]
      .flatMap(([, group]) =>
        stack<ChartRow>()
          .keys(group.map(({ key }) => key))
          .value(numeric)
          .offset(stackOffsetDiverging)(options.data as ChartRow[]),
      )
      .map((layer) => [layer.key, layer]),
  );
  const layerOf = (entry: ChartSeries) => (isStacked(entry) ? layers.get(entry.key) : undefined);
  const domainOf = (axis: ChartAxis) => {
    const values = [
      ...options.series
        .filter((entry) => axisOf(entry) === axis)
        .flatMap(
          (entry) => layerOf(entry)?.flat() ?? options.data.map((row) => numeric(row, entry.key)),
        ),
      ...(options.targets ?? [])
        .filter((target) => axisOf(target) === axis)
        .map(({ value }) => value),
    ].filter(Number.isFinite);
    let [low, high] = [0, 0];
    for (const value of values) {
      low = Math.min(low, value);
      high = Math.max(high, value);
    }
    return niceSpan([low, high], 5);
  };
  const domains = (hasTwoAxes ? chartAxes : (["start"] as const)).map(domainOf);
  const spans = alignZero(domains);
  const scales = spans.map((span) => linearScale(span, [plot.bottom, plot.top]));
  const placeOf = (entry: { axis?: ChartAxis }) => (axisOf(entry) === "end" ? 1 : 0);
  const yOf = (entry: { axis?: ChartAxis }) => scales[placeOf(entry)]!;
  const formatOf = (axis: ChartAxis) =>
    options.series.find((entry) => axisOf(entry) === axis)?.format ?? format;
  const ticksOf = (axis: ChartAxis) =>
    ticksIn(spans[placeOf({ axis })]!, 5).map((value) => ({
      label: formatOf(axis)(value),
      position: yOf({ axis })(value),
    }));
  const baseline = scales[0]!(0);
  const bars = options.series.filter((entry) => markOf(entry) === "bar");
  const columnOf = (entry: ChartSeries) => (isStacked(entry) ? axisOf(entry) : entry.key);
  const band = bandScale(labels, [plot.left, plot.right], { inner: 0.2, outer: 0.1 });
  const point = bandScale(labels, [plot.left, plot.right], { inner: 1, outer: 0.5 });
  const center = (label: string) =>
    bars.length > 0 ? band.at(label) + band.width / 2 : point.at(label);
  const inner = bandScale(bars.map(columnOf), [0, band.width], { inner: 0.1, outer: 0 });
  const step =
    labels.length > 1 ? point.at(labels[1]!) - point.at(labels[0]!) : plot.right - plot.left;

  const series = options.series.map((entry, index): ChartSeriesLayout => {
    const layer = layerOf(entry);
    const mark = markOf(entry);
    const y = yOf(entry);
    const top = (row: number) => y(layer ? layer[row]![1] : numeric(options.data[row]!, entry.key));
    const bottom = (row: number) => (layer ? y(layer[row]![0]) : baseline);
    const points = labels.map((label, row) => ({ x: center(label), y: top(row) }));
    const shapes =
      mark === "bar"
        ? labels.map((label, row) => {
            const x = band.at(label) + inner.at(columnOf(entry));
            const width = inner.width;
            const high = Math.min(top(row), bottom(row));
            const low = Math.max(top(row), bottom(row));
            const outermost = bars.findLast((bar) => columnOf(bar) === columnOf(entry)) === entry;
            const inset = bars.find((bar) => columnOf(bar) === columnOf(entry)) === entry ? 0 : gap;
            return {
              path: barPath(x, high, width, low - inset, outermost && top(row) < bottom(row)),
              x,
              y: high,
              width,
              height: Math.max(low - inset - high, 0),
            };
          })
        : [];
    const shown = (row: number) => layer !== undefined || !isMissing(options.data[row]!, entry.key);
    const isAlone = (row: number) =>
      shown(row) && !(row > 0 && shown(row - 1)) && !(row < rows.length - 1 && shown(row + 1));
    const trace = line<number>()
      .defined(shown)
      .x((row) => points[row]!.x)
      .y((row) => points[row]!.y)
      .curve(curveMonotoneX);
    const fill = area<number>()
      .defined(shown)
      .x((row) => points[row]!.x)
      .y0(bottom)
      .y1(top)
      .curve(curveMonotoneX);
    return {
      ...entry,
      slot: index + 1,
      line: mark === "bar" ? null : trace(rows),
      area: mark === "area" ? fill(rows) : null,
      bars: shapes,
      points,
      dots: mark === "bar" ? [] : points.filter((_, row) => isAlone(row)),
      bubbles: [],
    };
  });

  const half = (bars.length > 0 ? band.step : step) / 2;
  const categories = table.map((row) => ({
    ...row,
    x: center(row.label),
    y: 0,
    start: Math.max(center(row.label) - half, plot.left),
    end: Math.min(center(row.label) + half, plot.right),
  }));

  const every = Math.max(
    1,
    Math.ceil(labels.length / Math.max(1, Math.floor((plot.right - plot.left) / 64))),
  );
  return {
    ...plainLayout(options, categories),
    center: { x: (plot.left + plot.right) / 2, y: (plot.top + plot.bottom) / 2 },
    plot,
    baseline,
    xTicks: categories
      .filter((_, row) => row % every === 0)
      .map((category) => ({ label: category.label, position: category.x })),
    yTicks: ticksOf("start"),
    endTicks: hasTwoAxes ? ticksOf("end") : [],
    targets: targetLines(
      (options.targets ?? [])
        .filter(({ value }) => Number.isFinite(value))
        .map((target) => ({
          label: `${target.label} ${formatOf(axisOf(target))(target.value)}`,
          position: yOf(target)(target.value),
        })),
      series,
      plot,
    ),
    series: series.toSorted(
      (a, b) => chartMarks.indexOf(markOf(a)) - chartMarks.indexOf(markOf(b)),
    ),
    categories,
  };
}

export const nearestCategory = (layout: ChartLayout, x: number, y = 0) => {
  const distance = (category: ChartCategory) =>
    layout.spokes.length ? Math.hypot(category.x - x, category.y - y) : Math.abs(category.x - x);
  let nearest = 0;
  for (const [index, category] of layout.categories.entries())
    if (distance(category) < distance(layout.categories[nearest]!)) nearest = index;
  return nearest;
};

const outside = (value: number, low: number, high: number) =>
  Math.max(low - value, value - high, 0);

export const nearestValue = (layout: ChartLayout, category: number, x: number, y: number) => {
  const { values } = layout.categories[category]!;
  let nearest = values.findIndex(({ text }) => text !== "");
  let least = Infinity;
  for (const { slot, bars, points } of layout.series) {
    if (values[slot - 1]!.text === "") continue;
    const bar = bars[category];
    const spot = points[category]!;
    const distance = bar
      ? Math.hypot(outside(x, bar.x, bar.x + bar.width), outside(y, bar.y, bar.y + bar.height))
      : Math.max(Math.hypot(spot.x - x, spot.y - y) - 8, 0);
    if (distance > least) continue;
    least = distance;
    nearest = slot - 1;
  }
  return nearest;
};

export const chartSpot = (layout: ChartLayout, x: number, y: number): ChartSpot | undefined => {
  if (layout.slices.length) return undefined;
  let nearest: ChartSpot | undefined;
  let least = Infinity;
  for (const { slot, bubbles } of layout.series)
    for (const bubble of bubbles) {
      const distance = Math.max(Math.hypot(bubble.x - x, bubble.y - y) - bubble.r, 0);
      if (distance > least) continue;
      least = distance;
      nearest = { index: bubble.index, at: slot - 1 };
    }
  if (nearest) return nearest;
  const index = nearestCategory(layout, x, y);
  return { index, at: nearestValue(layout, index, x, y) };
};

export const describeCategory = ({ label, values }: ChartTableRow, key?: string) => {
  const known = values.filter(
    ({ key: own, slot, text }) => text !== "" && (key === undefined || own === key || slot === 0),
  );
  const said = known.map((value) => `${value.label} ${value.text}`).join(", ");
  return said ? `${label}: ${said}` : label;
};

export const chartSummary = (
  kind: ChartKind,
  series: readonly ChartSeries[],
  labels: string[],
  targets: readonly ChartTick[],
  t: TranslateGroup<typeof chartMessages>,
  locale?: string,
) => {
  const list = new Intl.ListFormat(locale, { type: "conjunction" });
  const names = list.format(series.map((entry) => entry.label));
  const isMixed = (chartMarks as readonly string[]).includes(kind);
  const shown = new Set(series.map((entry) => (isMixed && entry.kind) || kind));
  const kinds = list.format([...(shown.size ? shown : [kind])].map((name) => t(`chart.${name}`)));
  const [from, to] = [labels[0], labels.at(-1)];
  const text =
    labels.length > 1
      ? t("chart.summaryRange", { kinds, names, from: from!, to: to! })
      : t("chart.summary", { kinds, names });
  const sentence = text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
  return [sentence, ...targets.map(({ label }) => `${label}.`)].join(" ");
};
