import { expect, test } from "vitest";
import { chartLayout, describeCategory, type ChartKind } from "./chart.ts";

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
