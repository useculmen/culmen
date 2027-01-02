import { expect, test } from "vitest";
import {
  chartKinds,
  chartLayout,
  chartSpot,
  describeCategory,
  chartSummary,
  loadChartLayout,
  nearestValue,
  type ChartKind,
  type ChartOptions,
} from "./chart.ts";
import { chartMessages } from "./messages/chart.ts";
import { translateGroup } from "./translate.ts";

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
  expect(chartSummary("bar", [], ["May", "June"], [], translateGroup(chartMessages))).toMatch(
    /^Bar chart/,
  );
});

const scatter = async (options: Partial<ChartOptions> = {}) => {
  const layoutFor = await loadChartLayout("scatter")!;
  return layoutFor({
    kind: "scatter",
    data: [
      { price: 30, sold: 500, stock: 100 },
      { price: 10, sold: 900, stock: 25 },
      { price: "", sold: 700, stock: 50 },
      { price: 20, stock: 400 },
    ],
    x: "price",
    series: [{ key: "sold", label: "Sold" }],
    width: 400,
    height: 200,
    ...options,
  });
};

test("loads code only for the kinds that need it, and shows their rows before", () => {
  expect(chartKinds.filter((kind) => loadChartLayout(kind))).toEqual(["scatter", "waterfall"]);
  const { width, series, rows, categories } = layoutOf("scatter");
  expect(width).toBe(0);
  expect(series).toEqual([]);
  expect(rows).toHaveLength(4);
  expect(categories).toHaveLength(4);
});

test("puts the points of a scatter chart from low to high, each with the row it came from", async () => {
  const { categories, rows, series, xTicks, yTicks, plot } = await scatter();
  expect(categories.map(({ label, row }) => [label, row])).toEqual([
    ["price 10", 1],
    ["price 20", 3],
    ["price 30", 0],
  ]);
  expect(rows.map(({ row }) => row)).toEqual([1, 3, 0, 2]);
  const { bubbles } = series[0]!;
  expect(bubbles.map(({ index }) => index)).toEqual([0, 2]);
  expect(bubbles[0]!.x).toBeLessThan(bubbles[1]!.x);
  expect(bubbles[0]!.y).toBeLessThan(bubbles[1]!.y);
  expect(xTicks[0]!.label).toBe("10");
  expect(yTicks[0]!.label).toBe("500");
  for (const { x, y, r } of bubbles) {
    expect(x - r).toBeGreaterThanOrEqual(plot.left);
    expect(x + r).toBeLessThanOrEqual(plot.right);
    expect(y - r).toBeGreaterThanOrEqual(plot.top);
    expect(y + r).toBeLessThanOrEqual(plot.bottom);
  }
});

test("gives a point four times the area for four times the size, and draws small ones on top", async () => {
  const { series, columns, categories } = await scatter({ bubble: "stock", bubbleLabel: "Stock" });
  const [large, small] = series[0]!.bubbles;
  expect([large!.index, small!.index]).toEqual([2, 0]);
  expect(large!.r / small!.r).toBeCloseTo(2);
  expect(columns).toEqual(["Sold", "Stock"]);
  expect(describeCategory(categories[0]!)).toBe("price 10: Sold 900, Stock 25");
  expect(describeCategory(categories[0]!, "sold")).toBe("price 10: Sold 900, Stock 25");
});

test.each([
  [10_200, 12_900, ["10K", "10.5K", "11K", "11.5K", "12K", "12.5K", "13K"]],
  [1_000_100, 1_000_900, ["1M", "1.0002M", "1.0004M", "1.0006M"]],
  [0.0000001, 0.0000005, ["0.0000001", "0.0000002", "0.0000003"]],
])(
  "writes each tick from %d to %d of a scatter chart as its own number",
  async (low, high, start) => {
    const { xTicks, yTicks } = await scatter({
      data: [
        { price: low, sold: low },
        { price: high, sold: high },
      ],
      height: 400,
    });
    for (const ticks of [xTicks, yTicks]) {
      const labels = ticks.map(({ label }) => label);
      expect(new Set(labels).size).toBe(labels.length);
    }
    expect(xTicks.slice(0, start.length).map(({ label }) => label)).toEqual(start);
  },
);

test("writes the values of a scatter chart's y axis with the format of the app", async () => {
  const { yTicks } = await scatter({ format: (value) => `$${value}` });
  expect(yTicks[0]!.label).toBe("$500");
});

test("finds the point of a scatter chart nearest in both directions, and the small one in a large one", async () => {
  const layout = await scatter({
    data: [
      { price: 10, sold: 100, kept: 900, stock: 1 },
      { price: 10.1, sold: 100, kept: 880, stock: 100 },
      { price: 30, sold: 0, kept: 1000, stock: 1 },
    ],
    series: [
      { key: "sold", label: "Sold" },
      { key: "kept", label: "Kept" },
    ],
    bubble: "stock",
  });
  const small = layout.series[1]!.bubbles.find(({ index }) => index === 0)!;
  expect(chartSpot(layout, small.x, small.y)).toEqual({ index: 0, at: 1 });
  expect(chartSpot(layout, small.x, layout.plot.bottom)).toMatchObject({ at: 0 });
});

test("draws a scatter chart of one row, of none and with a target", async () => {
  const [one, none] = [
    await scatter({ data: [{ price: 5, sold: 3 }] }),
    await scatter({ data: [] }),
  ];
  expect(one.series[0]!.bubbles).toHaveLength(1);
  expect(Object.values(one.series[0]!.bubbles[0]!).every(Number.isFinite)).toBe(true);
  expect(none.categories).toEqual([]);
  const { targets, plot } = await scatter({ targets: [{ label: "Goal", value: 2000 }] });
  expect(targets[0]!.label).toBe("Goal 2K");
  expect(targets[0]!.position).toBeGreaterThanOrEqual(plot.top);
});

const waterfall = async (options: Partial<ChartOptions> = {}) => {
  const layoutFor = await loadChartLayout("waterfall")!;
  return layoutFor({
    kind: "waterfall",
    data: [
      { step: "Start", amount: 0.1, sum: true },
      { step: "Sales", amount: 0.2 },
      { step: "Unknown" },
      { step: "Costs", amount: -0.8 },
      { step: "End", sum: true },
    ],
    x: "step",
    series: [{ key: "amount", label: "Cash" }],
    total: "sum",
    totalLabel: "Balance",
    width: 500,
    height: 200,
    format: String,
    ...options,
  });
};

test("starts each bar of a waterfall chart where the last one ended, also below 0", async () => {
  const { series, rows, columns, links, baseline } = await waterfall();
  expect(rows.map(({ values }) => values.map(({ text }) => text))).toEqual([
    ["0.1", "0.1"],
    ["+0.2", "0.3"],
    ["", "0.3"],
    ["−0.8", "-0.5"],
    ["-0.5", "-0.5"],
  ]);
  expect(columns).toEqual(["Cash", "Balance"]);
  const [start, sales, unknown, costs, end] = series[0]!.bars;
  expect(start!.y + start!.height).toBeCloseTo(baseline);
  expect(sales!.y + sales!.height).toBeCloseTo(start!.y);
  expect(unknown!.height).toBe(0);
  expect(costs!.y).toBeCloseTo(sales!.y);
  expect(end!.y).toBeCloseTo(baseline);
  expect(end!.y + end!.height).toBeCloseTo(costs!.y + costs!.height);
  expect(links.map(({ y }) => y)).toEqual([start!.y, sales!.y, sales!.y, links[3]!.y]);
  expect(links[2]!.x1).toBe(unknown!.x);
});

test("keeps every digit of a long running total of a waterfall chart", async () => {
  const { rows } = await waterfall({
    data: [
      { step: "Start", amount: 1_234_567_890_123, sum: true },
      { step: "Fee", amount: 0.45 },
    ],
  });
  expect(rows[1]!.values[1]!.text).toBe("1234567890123.45");
});

test("leaves out labels of a waterfall chart that would touch, and draws one with no rows", async () => {
  const narrow = await waterfall({ width: 200 });
  expect(narrow.xTicks.length).toBeLessThan(5);
  expect((await waterfall()).xTicks).toHaveLength(5);
  expect((await waterfall({ data: [] })).categories).toEqual([]);
});

test("refuses a waterfall chart of two series", async () => {
  const series = [
    { key: "a", label: "A" },
    { key: "b", label: "B" },
  ];
  await expect(waterfall({ series })).rejects.toThrow(RangeError);
});
