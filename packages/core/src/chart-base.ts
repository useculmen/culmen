import type {
  ChartLayout,
  ChartOptions,
  ChartPoint,
  ChartRow,
  ChartSeriesLayout,
  ChartTableRow,
  ChartTargetLine,
  ChartTick,
} from "./chart.ts";

export const margin = { top: 8, right: 8, bottom: 28, left: 48 };
export const radius = 4;
export const gap = 2;

export const chartFormatIn = (locale?: string) => {
  const numbers = new Intl.NumberFormat(locale, { notation: "compact" });
  return (value: number) => numbers.format(value);
};

export const defaultChartFormat = (value: number) => chartFormatIn()(value);

export const numeric = (row: ChartRow, key: string) => {
  const value = Number(row[key]);
  return Number.isFinite(value) ? value : 0;
};

export const isMissing = (row: ChartRow, key: string) => {
  const value = row[key];
  return value === null || value === undefined || value === "" || !Number.isFinite(Number(value));
};

export const categoryLabel = (row: ChartRow, x: string) => String(row[x] ?? "");

export const barPath = (
  x: number,
  top: number,
  width: number,
  bottom: number,
  rounded: boolean,
) => {
  const height = Math.max(bottom - top, 0);
  const r = rounded ? Math.min(radius, width / 2, height) : 0;
  return `M${x},${bottom}V${top + r}${r ? `Q${x},${top} ${x + r},${top}` : ""}H${x + width - r}${
    r ? `Q${x + width},${top} ${x + width},${top + r}` : ""
  }V${bottom}Z`;
};

const labelHeight = 16;
export const characterWidth = 7;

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

export const targetLines = (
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

export const chartRows = ({
  kind,
  data,
  x,
  series,
  locale,
  format = chartFormatIn(locale),
}: ChartOptions): ChartTableRow[] => {
  const rows = data.map((row, index) => ({
    row: index,
    label: categoryLabel(row, x),
    values: series.map((entry, at) => {
      const value = numeric(row, entry.key);
      return {
        key: entry.key,
        label: entry.label,
        slot: at + 1,
        value,
        text: isMissing(row, entry.key) ? "" : (entry.format ?? format)(value),
      };
    }),
  }));
  const place = ({ row }: ChartTableRow) =>
    isMissing(data[row]!, x) ? Infinity : numeric(data[row]!, x);
  return kind === "scatter" ? rows.toSorted((a, b) => place(a) - place(b) || 0) : rows;
};

export const plainLayout = (
  { width, height, series }: ChartOptions,
  rows: ChartTableRow[],
): ChartLayout => {
  const center = { x: width / 2, y: height / 2 };
  return {
    width,
    height,
    center,
    slices: [],
    rings: [],
    spokes: [],
    plot: { left: center.x, top: center.y, right: center.x, bottom: center.y },
    baseline: center.y,
    xTicks: [],
    xTitle: "",
    yTicks: [],
    endTicks: [],
    targets: [],
    links: [],
    series: [],
    categories: [],
    rows,
    columns: series.map(({ label }) => label),
  };
};
