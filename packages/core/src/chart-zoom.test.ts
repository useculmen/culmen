import { expect, test } from "vitest";
import { chartLayout, loadChartLayout, type ChartOptions, type ChartRange } from "./chart.ts";
import {
  chartStops,
  panWindow,
  rangeOf,
  stepChartZoom,
  windowOf,
  zoomLayout,
  zoomWindow,
} from "./chart-zoom.ts";

const days = Array.from({ length: 10 }, (_, day) => `Day ${day + 1}`);

const options = (more: Partial<ChartOptions> = {}): ChartOptions => ({
  kind: "bar",
  data: days.map((day, index) => ({ day, sold: (index + 1) * 10 })),
  x: "day",
  series: [{ key: "sold", label: "Sold" }],
  width: 400,
  height: 200,
  ...more,
});

test("reads a range back to the window that wrote it, for every window", () => {
  for (let start = 0; start < days.length; start += 1)
    for (let end = start + 2; end <= days.length; end += 1)
      expect(windowOf(days, rangeOf(days, { start, end }))).toEqual({ start, end });
});

test("keeps the shown rows when rows are added", () => {
  const range = { from: "Day 9", to: "Day 10" };
  expect(windowOf([...days, "Day 11"], range)).toEqual({ start: 8, end: 10 });
  expect(windowOf(["Day 0", ...days], range)).toEqual({ start: 9, end: 11 });
});

test.each<[string, ChartRange, [number, number]]>([
  ["an end that is gone", { from: "Day 3", to: "Gone" }, [2, 10]],
  ["a start that is gone", { from: "Gone", to: "Day 3" }, [0, 3]],
  ["both gone", { from: "Gone", to: "Lost" }, [0, 10]],
  ["ends the wrong way round", { from: "Day 8", to: "Day 3" }, [0, 10]],
  ["one row, as two", { from: "Day 10", to: "Day 10" }, [8, 10]],
])("shows %s", (_, range, [start, end]) => {
  expect(windowOf(days, range)).toEqual({ start, end });
});

test("reads numbers between the rows, also when a link wrote them as text", () => {
  const stops = [1, 5, 9, 20];
  expect(windowOf(stops, { from: 2, to: 15 })).toEqual({ start: 1, end: 3 });
  expect(windowOf(stops, { from: "5", to: "20" })).toEqual({ start: 1, end: 4 });
  expect(windowOf(stops, { from: 30, to: 40 })).toEqual({ start: 0, end: 4 });
});

test("zooms around a place, stays inside and leaves two rows", () => {
  expect(zoomWindow({ start: 0, end: 10 }, 10, 0.5, 2)).toEqual({ start: 1, end: 6 });
  expect(zoomWindow({ start: 0, end: 4 }, 10, 2, 0)).toEqual({ start: 0, end: 8 });
  expect(zoomWindow({ start: 6, end: 10 }, 10, 2, 7)).toEqual({ start: 2, end: 10 });
  expect(zoomWindow({ start: 4, end: 6 }, 10, 0.01)).toEqual({ start: 4, end: 6 });
  expect(zoomWindow({ start: 0, end: 1 }, 1, 0.5)).toEqual({ start: 0, end: 1 });
});

test("moves a window without changing its size", () => {
  expect(panWindow({ start: 2, end: 5 }, 10, 3)).toEqual({ start: 5, end: 8 });
  expect(panWindow({ start: 2, end: 5 }, 10, -9)).toEqual({ start: 0, end: 3 });
  expect(panWindow({ start: 2, end: 5 }, 10, 99)).toEqual({ start: 7, end: 10 });
});

test("keeps the row a person reads in view at every step in", () => {
  for (let place = 0; place < days.length; place += 1) {
    let range: ChartRange | null = null;
    for (let step = 0; step < 5; step += 1) {
      range = stepChartZoom(options(), range, "in", place);
      const { start, end } = windowOf(days, range);
      expect(start).toBeLessThanOrEqual(place);
      expect(end).toBeGreaterThan(place);
    }
    expect(windowOf(days, range)).toMatchObject({ end: windowOf(days, range).start + 2 });
  }
});

test("draws the shown rows, fits the scale to them and keeps the whole table", () => {
  const given = options();
  const everything = chartLayout(given);
  const part = zoomLayout(chartLayout, given, everything, { from: "Day 2", to: "Day 4" });
  expect(part.categories.map(({ row, label }) => [row, label])).toEqual([
    [1, "Day 2"],
    [2, "Day 3"],
    [3, "Day 4"],
  ]);
  expect(part.yTicks.at(-1)!.label).toBe("40");
  expect(part.rows).toBe(everything.rows);
  expect(zoomLayout(chartLayout, given, everything, null)).toBe(everything);
});

test("sorts the numbers of a scatter chart, takes rows that share one together and keeps the bubble sizes", async () => {
  const given = options({
    kind: "scatter",
    data: [
      { day: 30, sold: 5, size: 100 },
      { day: 10, sold: 1, size: 25 },
      { sold: 9, size: 4 },
      { day: 20, sold: 3, size: 25 },
      { day: 10, sold: 2, size: 25 },
    ],
    bubble: "size",
  });
  expect(chartStops(given)).toEqual([10, 20, 30]);
  const scatter = (await loadChartLayout("scatter"))!;
  const everything = scatter(given);
  const part = zoomLayout(scatter, given, everything, { from: 10, to: 20 });
  expect(part.categories.map(({ row }) => row)).toEqual([1, 4, 3]);
  expect(part.series[0]!.bubbles.map(({ r }) => r)).toEqual([12, 12, 12]);
  expect(part.rows).toHaveLength(5);
});
