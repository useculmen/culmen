import { scaleBand, scaleLinear, scalePoint } from "d3-scale";
import { arc, area, curveMonotoneX, line, pie, stack, stackOffsetDiverging } from "d3-shape";

export const chartKinds = ["bar", "line", "area", "pie", "donut", "radar", "radial"] as const;

export type ChartKind = (typeof chartKinds)[number];

export const chartSlots = 6;

export const chartMarks = ["area", "bar", "line"] as const;

export type ChartMark = (typeof chartMarks)[number];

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

export type ChartRow = Readonly<Record<string, unknown>>;

export interface ChartOptions {
  kind: ChartKind;
  data: readonly ChartRow[];
  x: string;
  series: readonly ChartSeries[];
  targets?: readonly ChartTarget[];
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
  dots: ChartPoint[];
}

export interface ChartCategory {
  row: number;
  label: string;
  x: number;
  y: number;
  start: number;
  end: number;
  values: { key: string; label: string; slot: number; value: number; text: string }[];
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
  yTicks: ChartTick[];
  endTicks: ChartTick[];
  targets: ChartTargetLine[];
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

const isMissing = (row: ChartRow, key: string) => {
  const value = row[key];
  return value === null || value === undefined || value === "" || !Number.isFinite(Number(value));
};

const categoryLabel = (row: ChartRow, x: string) => String(row[x] ?? "");

const barPath = (x: number, top: number, width: number, bottom: number, rounded: boolean) => {
  const height = Math.max(bottom - top, 0);
  const r = rounded ? Math.min(radius, width / 2, height) : 0;
  return `M${x},${bottom}V${top + r}${r ? `Q${x},${top} ${x + r},${top}` : ""}H${x + width - r}${
    r ? `Q${x + width},${top} ${x + width},${top + r}` : ""
  }V${bottom}Z`;
};

export const isRoundChart = (kind: ChartKind) =>
  kind === "pie" || kind === "donut" || kind === "radial";

const sweep = 1.5 * Math.PI;

const polygon = (points: readonly ChartPoint[]) =>
  points.length ? `M${points.map((p) => `${p.x},${p.y}`).join("L")}Z` : "";

function radialSlices(
  options: ChartOptions,
  series: ChartSeries,
  outer: number,
  center: ChartPoint,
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
      label: categoryLabel(row, options.x),
      slot: index + 1,
      path: ring(value) ?? "",
      track: ring({ startAngle: 0, endAngle: sweep }) ?? "",
      x: center.x + x,
      y: center.y + y,
    };
  });
}

function radarLayout(options: ChartOptions, format: (value: number) => string): ChartLayout {
  const labels = options.data.map((row) => categoryLabel(row, options.x));
  const center = { x: options.width / 2, y: options.height / 2 };
  const reach = Math.max(Math.min(options.width / 2 - 64, options.height / 2 - 20), 0);
  const values = options.data.flatMap((row) =>
    options.series.map((entry) => Math.max(numeric(row, entry.key), 0)),
  );
  const scale = scaleLinear()
    .domain([0, Math.max(0, ...values)])
    .nice(4)
    .range([0, reach]);
  const angle = (index: number) => (index / Math.max(labels.length, 1)) * 2 * Math.PI - Math.PI / 2;
  const at = (index: number, distance: number) => ({
    x: center.x + Math.cos(angle(index)) * distance,
    y: center.y + Math.sin(angle(index)) * distance,
  });
  const spokes = labels.map((label, index): ChartSpoke => {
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
    const points = labels.map((_, row) =>
      at(row, scale(Math.max(numeric(options.data[row]!, entry.key), 0))),
    );
    const path = polygon(points);
    return { ...entry, slot: index + 1, line: path, area: path, bars: [], points, dots: [] };
  });
  return {
    width: options.width,
    height: options.height,
    center,
    slices: [],
    rings: scale
      .ticks(4)
      .filter((value) => value > 0)
      .map((value) => polygon(labels.map((_, index) => at(index, scale(value))))),
    spokes,
    plot: { left: center.x, top: center.y, right: center.x, bottom: center.y },
    baseline: center.y,
    xTicks: [],
    yTicks: [],
    endTicks: [],
    targets: [],
    series,
    categories: spokes.map((spoke, row) => ({
      row,
      label: spoke.label,
      x: spoke.x,
      y: spoke.y,
      start: spoke.x,
      end: spoke.x,
      values: options.series.map((entry, index) => {
        const value = numeric(options.data[row]!, entry.key);
        return {
          key: entry.key,
          label: entry.label,
          slot: index + 1,
          value,
          text: isMissing(options.data[row]!, entry.key) ? "" : (entry.format ?? format)(value),
        };
      }),
    })),
  };
}

function roundLayout(options: ChartOptions, format: (value: number) => string): ChartLayout {
  if (options.series.length !== 1)
    throw new RangeError("A pie, donut or radial chart shows exactly one series.");
  if (options.data.length > chartSlots)
    throw new RangeError(
      `A pie, donut or radial chart shows at most ${chartSlots} categories. Fold the rest into an Other category.`,
    );
  const [series] = options.series as [ChartSeries];
  const outer = Math.max(Math.min(options.width, options.height) / 2 - margin.top, 0);
  const inner = options.kind === "donut" ? outer * 0.6 : 0;
  const center = { x: options.width / 2, y: options.height / 2 };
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
      ? radialSlices(options, series, outer, center)
      : arcs.map((slice, index) => {
          const [x, y] = shape.centroid(slice);
          return {
            label: categoryLabel(slice.data, options.x),
            slot: index + 1,
            path: shape(slice) ?? "",
            track: null,
            x: center.x + x,
            y: center.y + y,
          };
        });
  return {
    width: options.width,
    height: options.height,
    center,
    slices,
    rings: [],
    spokes: [],
    plot: { left: center.x, top: center.y, right: center.x, bottom: center.y },
    baseline: center.y,
    xTicks: [],
    yTicks: [],
    endTicks: [],
    targets: [],
    series: [],
    categories: slices.map((slice, row) => {
      const value = numeric(options.data[row]!, series.key);
      return {
        row,
        label: slice.label,
        x: slice.x,
        y: slice.y,
        start: slice.x,
        end: slice.x,
        values: [
          {
            key: series.key,
            label: series.label,
            slot: slice.slot,
            value,
            text: isMissing(options.data[row]!, series.key) ? "" : (series.format ?? format)(value),
          },
        ],
      };
    }),
  };
}

const chartAxes = ["start", "end"] as const;

export const usesTwoAxes = (series: readonly ChartSeries[]) =>
  series.some(({ axis }) => axis === "end") && series.some(({ axis }) => axis !== "end");

const alignZero = (domains: readonly number[][]) => {
  const spans = domains.map(([low, high]) => high! - low! || 1);
  const below = Math.max(...domains.map(([low], at) => -low! / spans[at]!));
  const above = Math.max(...domains.map(([, high], at) => high! / spans[at]!));
  return spans.map((span) =>
    [-below * span, above * span].map((value) => Number(value.toPrecision(12))),
  );
};

const labelHeight = 16;
const characterWidth = 7;

const marksUnder = (
  series: readonly ChartSeriesLayout[],
  left: number,
  right: number,
  top: number,
  bottom: number,
) => {
  const crosses = (from: ChartPoint, to: ChartPoint) => {
    const start = Math.max(from.x, left);
    const end = Math.min(to.x, right);
    if (start > end) return false;
    const yAt = (x: number) =>
      to.x === from.x ? from.y : from.y + ((to.y - from.y) * (x - from.x)) / (to.x - from.x);
    return Math.min(yAt(start), yAt(end)) < bottom && Math.max(yAt(start), yAt(end)) > top;
  };
  return series.reduce((count, { bars, line: path, points }) => {
    const covered = bars.filter(
      (bar) =>
        bar.x < right && bar.x + bar.width > left && bar.y < bottom && bar.y + bar.height > top,
    );
    const crossed =
      path === null ? [] : points.slice(1).filter((point, index) => crosses(points[index]!, point));
    return count + covered.length + crossed.length;
  }, 0);
};

const targetLines = (
  targets: readonly ChartTick[],
  series: readonly ChartSeriesLayout[],
  { left, top, right }: ChartLayout["plot"],
): ChartTargetLine[] => {
  let last = -Infinity;
  let isLeft = false;
  return targets
    .toSorted((a, b) => a.position - b.position)
    .map((target) => {
      const labelY =
        target.position - top < labelHeight ? target.position + 14 : target.position - 6;
      const width = target.label.length * characterWidth;
      const marks = (start: number) =>
        marksUnder(series, start, start + width, labelY - 12, labelY + 4);
      isLeft =
        Math.abs(labelY - last) < labelHeight
          ? !isLeft
          : marks(left + 4) < marks(right - 4 - width);
      last = labelY;
      return {
        ...target,
        labelX: isLeft ? left + 4 : right - 4,
        labelY,
        anchor: isLeft ? "start" : "end",
      };
    });
};

export function chartLayout(options: ChartOptions): ChartLayout {
  if (options.series.length > chartSlots)
    throw new RangeError(
      `A chart shows at most ${chartSlots} series. Fold the rest into an Other series or use small multiples.`,
    );
  const { format = defaultChartFormat } = options;
  if (isRoundChart(options.kind)) return roundLayout(options, format);
  if (options.kind === "radar") return radarLayout(options, format);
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
  const labels = options.data.map((row) => categoryLabel(row, options.x));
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
    return scaleLinear().domain([low, high]).nice(5).domain();
  };
  const domains = (hasTwoAxes ? chartAxes : (["start"] as const)).map(domainOf);
  const scales = alignZero(domains).map((domain) =>
    scaleLinear().domain(domain).range([plot.bottom, plot.top]),
  );
  const yOf = (entry: { axis?: ChartAxis }) => scales[axisOf(entry) === "end" ? 1 : 0]!;
  const formatOf = (axis: ChartAxis) =>
    options.series.find((entry) => axisOf(entry) === axis)?.format ?? format;
  const ticksOf = (axis: ChartAxis) =>
    yOf({ axis })
      .ticks(5)
      .map((value) => ({ label: formatOf(axis)(value), position: yOf({ axis })(value) }));
  const baseline = scales[0]!(0);
  const bars = options.series.filter((entry) => markOf(entry) === "bar");
  const columnOf = (entry: ChartSeries) => (isStacked(entry) ? axisOf(entry) : entry.key);
  const band = scaleBand<string>()
    .domain(labels)
    .range([plot.left, plot.right])
    .paddingInner(0.2)
    .paddingOuter(0.1);
  const point = scalePoint<string>().domain(labels).range([plot.left, plot.right]).padding(0.5);
  const center = (label: string) =>
    bars.length > 0 ? band(label)! + band.bandwidth() / 2 : point(label)!;
  const inner = scaleBand<string>()
    .domain(bars.map(columnOf))
    .range([0, band.bandwidth()])
    .paddingInner(0.1);
  const step = labels.length > 1 ? point(labels[1]!)! - point(labels[0]!)! : plot.right - plot.left;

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
            const x = band(label)! + inner(columnOf(entry))!;
            const width = inner.bandwidth();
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
    };
  });

  const half = (bars.length > 0 ? band.step() : step) / 2;
  const categories = labels.map((label, row) => ({
    row,
    label,
    x: center(label),
    y: 0,
    start: Math.max(center(label) - half, plot.left),
    end: Math.min(center(label) + half, plot.right),
    values: options.series.map((entry, index) => {
      const value = numeric(options.data[row]!, entry.key);
      return {
        key: entry.key,
        label: entry.label,
        slot: index + 1,
        value,
        text: isMissing(options.data[row]!, entry.key) ? "" : (entry.format ?? format)(value),
      };
    }),
  }));

  const every = Math.max(
    1,
    Math.ceil(labels.length / Math.max(1, Math.floor((plot.right - plot.left) / 64))),
  );
  return {
    width: options.width,
    height: options.height,
    center: { x: (plot.left + plot.right) / 2, y: (plot.top + plot.bottom) / 2 },
    slices: [],
    rings: [],
    spokes: [],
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

export const describeCategory = ({ label, values }: ChartCategory, key?: string) => {
  const known = values.filter((value) => value.text !== "" && (key ?? value.key) === value.key);
  const said = known.map((value) => `${value.label} ${value.text}`).join(", ");
  return said ? `${label}: ${said}` : label;
};

export const chartSummary = (
  kind: ChartKind,
  series: readonly ChartSeries[],
  labels: string[],
  targets: readonly ChartTick[] = [],
) => {
  const list = new Intl.ListFormat(undefined, { type: "conjunction" });
  const names = list.format(series.map((entry) => entry.label));
  const isMixed = (chartMarks as readonly string[]).includes(kind);
  const kinds =
    list.format(new Set(series.map((entry) => (isMixed && entry.kind) || kind))) || kind;
  const range = labels.length > 1 ? `, ${labels[0]} to ${labels.at(-1)}` : "";
  const goals = targets.map(({ label }) => ` ${label}.`).join("");
  return `${kinds[0]!.toUpperCase()}${kinds.slice(1)} chart of ${names}${range}.${goals}`;
};
