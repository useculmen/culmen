import { expect, test } from "vitest";
import {
  chartLayout,
  describeCategory,
  chartSummary,
  nearestValue,
  type ChartKind,
  type ChartOptions,
} from "./chart.ts";

const layoutOf = (kind: ChartKind) =>
  chartLayout({
    kind,
    data: [{ month: "May", sold: 3 }, { month: "June" }, { month: "July", sold: 0 }, { sold: 5 }],
    x: "month",
    series: [{ key: "sold", label: "Sold" }],
    width: 400,
    height: 200,
  });

test.each(["bar", "line", "area", "pie", "donut", "radar", "radial"] as const)(
  "says nothing for a missing value or label in a %s chart, and 0 only for 0",
  (kind) => {
    const { categories } = layoutOf(kind);
    expect(categories.map(({ values }) => values[0]!.text)).toEqual(["3", "", "0", "5"]);
    expect(categories.map(({ label }) => label)).toEqual(["May", "June", "July", ""]);
    expect(describeCategory(categories[0]!)).toBe("May: Sold 3");
    expect(describeCategory(categories[1]!)).toBe("June");
  },
);

test("breaks a line and an area where a value is missing", () => {
  expect(layoutOf("line").series[0]!.line!.match(/M/g)).toHaveLength(2);
  expect(layoutOf("area").series[0]!.area!.match(/M/g)).toHaveLength(2);
});

test("marks a value with a gap on both sides, which a line cannot show", () => {
  const { dots, points } = layoutOf("line").series[0]!;
  expect(dots).toEqual([points[0]]);
  expect(layoutOf("bar").series[0]!.dots).toEqual([]);
});

const combined = (options: Partial<ChartOptions> = {}) =>
  chartLayout({
    kind: "bar",
    data: [
      { month: "May", sold: 300, returned: 100, rate: -0.5 },
      { month: "June", sold: 600, returned: 200, rate: 0.5 },
    ],
    x: "month",
    series: [
      { key: "rate", label: "Rate", kind: "line", axis: "end" },
      { key: "sold", label: "Sold" },
      { key: "returned", label: "Returned" },
    ],
    width: 400,
    height: 200,
    ...options,
  });

test("draws lines over bars, centered on them, and keeps each series' color", () => {
  const { series, categories } = combined();
  expect(series.map(({ key }) => key)).toEqual(["sold", "returned", "rate"]);
  expect(series.map(({ slot }) => slot)).toEqual([2, 3, 1]);
  const [first, second, line] = series;
  const middle = (first!.bars[0]!.x + second!.bars[0]!.x + second!.bars[0]!.width) / 2;
  expect(line!.points[0]!.x).toBeCloseTo(middle);
  expect(categories[0]!.x).toBeCloseTo(middle);
});

test("puts 0 at the same height on both axes", () => {
  const { yTicks, endTicks, baseline } = combined();
  const zero = (ticks: typeof yTicks) => ticks.find(({ label }) => label === "0")!.position;
  expect(zero(yTicks)).toBeCloseTo(baseline);
  expect(zero(endTicks)).toBeCloseTo(baseline);
});

test("stacks bars and leaves the line where its own value is", () => {
  const { series } = combined({ stacked: true });
  const [sold, returned, rate] = series;
  expect(returned!.bars[0]!.x).toBe(sold!.bars[0]!.x);
  expect(returned!.points[0]!.y).toBeLessThan(sold!.points[0]!.y);
  expect(rate!.points).toEqual(combined().series[2]!.points);
});

test("grows the scale to include a target, and keeps close labels apart", () => {
  const { targets, plot } = combined({
    targets: [
      { label: "Goal", value: 2000 },
      { label: "Limit", value: 1990 },
      { label: "Unknown", value: Number.NaN },
    ],
  });
  expect(targets.map(({ label }) => label)).toEqual(["Goal 2K", "Limit 2K"]);
  expect(targets[0]!.position).toBeGreaterThanOrEqual(plot.top);
  expect(new Set(targets.map(({ anchor }) => anchor)).size).toBe(2);
});

test("finds the value nearest a point, and the line first where they overlap", () => {
  const layout = combined();
  const [sold, returned, rate] = layout.series;
  const bar = returned!.bars[1]!;
  expect(nearestValue(layout, 1, bar.x + 2, bar.y + 2)).toBe(2);
  expect(nearestValue(layout, 1, sold!.bars[1]!.x + 1, layout.baseline - 1)).toBe(1);
  expect(nearestValue(layout, 1, rate!.points[1]!.x, rate!.points[1]!.y)).toBe(0);
});

test("keeps labels apart when the top one moves below its line", () => {
  const { targets } = combined({
    height: 256,
    targets: [
      { label: "Goal", value: 1000 },
      { label: "Limit", value: 920 },
    ],
  });
  expect(new Set(targets.map(({ anchor }) => anchor)).size).toBe(2);
});

const anchorFor = (sold: readonly number[]) =>
  chartLayout({
    kind: "bar",
    width: 400,
    height: 256,
    x: "month",
    data: sold.map((value, month) => ({ month: String(month), value })),
    series: [
      { key: "value", label: "Sold" },
      { key: "value", label: "Trend", kind: "line" },
    ],
    targets: [{ label: "Goal", value: 60 }],
  }).targets[0]!.anchor;

test("puts a target's label on the side with fewer bars and lines under it", () => {
  expect(anchorFor([40, 50, 45, 60, 55, 80])).toBe("start");
  expect(anchorFor([80, 55, 60, 45, 50, 40])).toBe("end");
  expect(anchorFor([40, 40, 40, 40, 40, 40])).toBe("end");
});

test("draws a line at its own value when a stacked bar has the same key", () => {
  const { series } = combined({
    stacked: true,
    series: [
      { key: "returned", label: "Returned" },
      { key: "sold", label: "Sold" },
      { key: "sold", label: "Trend", kind: "line" },
    ],
  });
  const [, bar, trend] = series;
  expect(trend!.points[0]!.y).toBeGreaterThan(bar!.points[0]!.y);
});

test("draws nothing, without failing, before its series arrive", () => {
  expect(combined({ series: [] }).series).toEqual([]);
  expect(chartSummary("bar", [], ["May", "June"])).toMatch(/^Bar chart/);
});
