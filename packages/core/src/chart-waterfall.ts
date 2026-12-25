import { scaleBand, scaleLinear } from "d3-scale";
import type { ChartBar, ChartLayoutFor, ChartTone } from "./chart.ts";
import {
  characterWidth,
  chartRows,
  defaultChartFormat,
  isMissing,
  margin,
  numeric,
  plainLayout,
  radius,
} from "./chart-base.ts";

const barBetween = (x: number, width: number, from: number, to: number): ChartBar => {
  const height = Math.abs(from - to);
  const r = Math.min(radius, width / 2, height);
  const bend = to < from ? to + r : to - r;
  return {
    path: `M${x},${from}V${bend}Q${x},${to} ${x + r},${to}H${x + width - r}Q${x + width},${to} ${x + width},${bend}V${from}Z`,
    x,
    y: Math.min(from, to),
    width,
    height,
  };
};

const signed = (value: number, format: (value: number) => string) =>
  value < 0 ? `\u2212${format(-value)}` : value > 0 ? `+${format(value)}` : format(value);

export const waterfallLayout: ChartLayoutFor = (options) => {
  const { data, series, total, totalLabel = "" } = options;
  if (series.length !== 1) throw new RangeError("A waterfall chart shows exactly one series.");
  const entry = series[0]!;
  const format = entry.format ?? options.format ?? defaultChartFormat;
  let sum = 0;
  const steps = chartRows(options).map((row) => {
    const source = data[row.row]!;
    const isKnown = !isMissing(source, entry.key);
    const change = numeric(source, entry.key);
    const isTotal = total !== undefined && source[total] === true;
    const from = isTotal ? 0 : sum;
    if (isTotal) sum = isKnown ? change : sum;
    else sum = Number((sum + change).toPrecision(15));
    const tone: ChartTone = isTotal ? "total" : change < 0 ? "down" : "up";
    const text = isTotal ? format(sum) : isKnown ? signed(change, format) : "";
    const values = [
      { ...row.values[0]!, value: isTotal ? sum : change, text, tone },
      { key: entry.key, label: totalLabel, slot: 0, value: sum, text: format(sum) },
    ];
    return { row: { ...row, values }, from, to: sum, tone };
  });
  const plot = {
    left: margin.left,
    top: margin.top,
    right: Math.max(options.width - margin.right, margin.left + 1),
    bottom: Math.max(options.height - margin.bottom, margin.top + 1),
  };
  const ends = steps.map(({ to }) => to);
  const y = scaleLinear()
    .domain([ends.reduce((a, b) => Math.min(a, b), 0), ends.reduce((a, b) => Math.max(a, b), 0)])
    .nice(5)
    .range([plot.bottom, plot.top]);
  const band = scaleBand<number>()
    .domain(steps.keys())
    .range([plot.left, plot.right])
    .paddingInner(0.2)
    .paddingOuter(0.1);
  const width = band.bandwidth();
  const bars = steps.map(({ from, to, tone }, index) => ({
    ...barBetween(band(index)!, width, y(from), y(to)),
    tone,
  }));
  const rows = steps.map(({ row }) => row);
  const categories = rows.map((row, index) => {
    const start = band(index)!;
    return { ...row, x: start + width / 2, y: 0, start, end: start + width };
  });
  const longest = Math.max(0, ...rows.map(({ label }) => label.length)) * characterWidth + 8;
  const every = Math.max(1, Math.ceil(longest / band.step()));
  const plain = plainLayout(options, rows);
  return {
    ...plain,
    center: { x: (plot.left + plot.right) / 2, y: (plot.top + plot.bottom) / 2 },
    plot,
    baseline: y(0),
    xTicks: categories
      .filter((_, index) => index % every === 0)
      .map(({ label, x }) => ({ label, position: x })),
    yTicks: y.ticks(5).map((value) => ({ label: format(value), position: y(value) })),
    links: bars.slice(1).map(({ x }, index) => {
      const before = bars[index]!;
      return { x1: before.x + (before.height ? width : 0), x2: x, y: y(steps[index]!.to) };
    }),
    series: [
      {
        ...entry,
        slot: 1,
        line: null,
        area: null,
        bars,
        points: categories.map(({ x }, index) => ({ x, y: y(steps[index]!.to) })),
        dots: [],
        bubbles: [],
      },
    ],
    categories,
    columns: [...plain.columns, totalLabel],
  };
};
