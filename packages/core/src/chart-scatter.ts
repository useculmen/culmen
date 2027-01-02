import type { ChartLayoutFor, ChartSeriesLayout } from "./chart.ts";
import {
  chartRows,
  chartFormatIn,
  isMissing,
  margin,
  numeric,
  plainLayout,
  targetLines,
} from "./chart-base.ts";
import { linearScale, niceSpan, ticksIn } from "./chart-scale.ts";

const pointRadius = 4;
const smallestBubble = 3;
const largestBubble = 24;
const titleHeight = 20;

const extent = (values: readonly number[]): [low: number, high: number] =>
  values.length
    ? values.reduce(
        ([low, high], value) => [Math.min(low, value), Math.max(high, value)],
        [Infinity, -Infinity],
      )
    : [0, 0];

const magnitude = (value: number) => Math.floor(Math.log10(Math.abs(value)) + 1e-9);

const digitsFor = (value: number, step: number) =>
  value === 0 || step === 0 ? 15 : Math.max(magnitude(value) - magnitude(step) + 1, 1);

const tickLabels = (ticks: readonly number[], compactFrom: number, locale?: string) => {
  const step = ticks.length > 1 ? ticks[1]! - ticks[0]! : 0;
  return ticks.map((value) =>
    new Intl.NumberFormat(locale, {
      ...(Math.abs(value) < compactFrom ? { useGrouping: false } : { notation: "compact" }),
      maximumSignificantDigits: digitsFor(value, step),
    }).format(value),
  );
};

export const scatterLayout: ChartLayoutFor = (options) => {
  const { data, x: field, xLabel = field, bubble, bubbleLabel = bubble ?? "" } = options;
  const { format = chartFormatIn(options.locale) } = options;
  const table = chartRows(options);
  const rows = bubble
    ? table.map((row) => {
        const value = numeric(data[row.row]!, bubble);
        const text = isMissing(data[row.row]!, bubble) ? "" : format(value);
        const size = { key: bubble, label: bubbleLabel, slot: 0, value, text };
        return { ...row, values: [...row.values, size] };
      })
    : table;
  const placed = rows.filter(({ row }) => !isMissing(data[row]!, field));
  const inset = bubble ? largestBubble : 2 * pointRadius;
  const plot = {
    left: margin.left,
    top: margin.top,
    right: Math.max(options.width - margin.right, margin.left + 2 * inset + 1),
    bottom: Math.max(options.height - margin.bottom - titleHeight, margin.top + 2 * inset + 1),
  };
  const targets = (options.targets ?? []).filter(({ value }) => Number.isFinite(value));
  const shown = placed.flatMap(({ values }) =>
    values.filter(({ slot, text }) => slot && text).map(({ value }) => value),
  );
  const count = Math.min(Math.max(Math.floor((plot.right - plot.left) / 64), 2), 8);
  const across = niceSpan(extent(placed.map(({ row }) => numeric(data[row]!, field))), count);
  const x = linearScale(across, [plot.left + inset, plot.right - inset]);
  const up = niceSpan(extent([...shown, ...targets.map(({ value }) => value)]), 5);
  const y = linearScale(up, [plot.bottom - inset, plot.top + inset]);
  const { bubbleMax: most = bubble ? extent(data.map((row) => numeric(row, bubble)))[1] : 0 } =
    options;
  const radiusOf = (row: number) => {
    if (!bubble) return pointRadius;
    const share = most > 0 ? Math.max(numeric(data[row]!, bubble), 0) / most : 0;
    return Math.max(largestBubble * Math.sqrt(share), smallestBubble);
  };
  const series = options.series.map((entry, at): ChartSeriesLayout => {
    const points = placed.map(({ row, values }) => ({
      x: x(numeric(data[row]!, field)),
      y: y(values[at]!.value),
    }));
    return {
      ...entry,
      slot: at + 1,
      line: null,
      area: null,
      bars: [],
      points,
      dots: [],
      bubbles: points
        .map((point, index) => ({ ...point, index, r: radiusOf(placed[index]!.row) }))
        .filter(({ index }) => placed[index]!.values[at]!.text !== "")
        .toSorted((a, b) => b.r - a.r),
    };
  });
  const given = options.series[0]?.format ?? options.format;
  const formatOf = given ?? chartFormatIn(options.locale);
  const xValues = ticksIn(across, count);
  const xLabels = tickLabels(xValues, 10_000, options.locale);
  const yValues = ticksIn(up, 5);
  const yLabels = given ? yValues.map(given) : tickLabels(yValues, 0, options.locale);
  const plain = plainLayout(options, rows);
  return {
    ...plain,
    center: { x: (plot.left + plot.right) / 2, y: (plot.top + plot.bottom) / 2 },
    plot,
    baseline: plot.bottom,
    xTicks: xValues.map((value, at) => ({ label: xLabels[at]!, position: x(value) })),
    xTitle: xLabel,
    yTicks: yValues.map((value, at) => ({ label: yLabels[at]!, position: y(value) })),
    targets: targetLines(
      targets.map(({ label, value }) => ({
        label: `${label} ${formatOf(value)}`,
        position: y(value),
      })),
      series,
      plot,
    ),
    series,
    categories: placed.map((row) => {
      const position = x(numeric(data[row.row]!, field));
      return {
        ...row,
        label: `${xLabel} ${row.label}`,
        x: position,
        y: 0,
        start: position,
        end: position,
      };
    }),
    columns: bubble ? [...plain.columns, bubbleLabel] : plain.columns,
  };
};
