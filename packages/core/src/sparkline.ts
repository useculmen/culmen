import { area, curveMonotoneX, line } from "d3-shape";

export const sparklineSize = { width: 100, height: 32 } as const;

export interface SparklinePaths {
  line: string;
  area: string;
  end: string;
}

const inset = 3;

export function sparklinePaths(values: readonly (number | null)[]): SparklinePaths {
  const known = values.filter((value) => value !== null && Number.isFinite(value)) as number[];
  const low = Math.min(...known);
  const range = Math.max(...known) - low;
  const { width, height } = sparklineSize;
  const x = (index: number) =>
    values.length > 1 ? (index / (values.length - 1)) * width : width / 2;
  const y = (value: number) =>
    range === 0 ? height / 2 : height - inset - ((value - low) / range) * (height - 2 * inset);
  const points = values.map((value, index) => ({ value, index }));
  const last = points.findLast(({ value }) => Number.isFinite(value));
  const trace = line<(typeof points)[number]>()
    .defined(({ value }) => Number.isFinite(value))
    .x(({ index }) => x(index))
    .y(({ value }) => y(value!))
    .curve(curveMonotoneX)
    .digits(2);
  const fill = area<(typeof points)[number]>()
    .defined(({ value }) => Number.isFinite(value))
    .x(({ index }) => x(index))
    .y0(height)
    .y1(({ value }) => y(value!))
    .curve(curveMonotoneX)
    .digits(2);
  return {
    line: trace(points) ?? "",
    area: fill(points) ?? "",
    end: last ? (trace([last])?.replace(/Z$/, "h0") ?? "") : "",
  };
}
