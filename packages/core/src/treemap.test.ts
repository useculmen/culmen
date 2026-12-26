import { expect, test } from "vitest";
import { treemapLayout, treemapSpot, type TreemapBox, type TreemapOptions } from "./treemap.ts";

const costs = [
  { what: "Tools", team: "Product", cost: 60 },
  { what: "Salaries", team: "Product", cost: 420 },
  { what: "Refund", team: "Sales", cost: -20 },
  { what: "Ads", team: "Sales", cost: 200 },
  { what: "Travel", team: "Sales", cost: 40 },
  { what: "Gifts", team: "Sales", cost: 0 },
  { what: "Unknown", team: "Sales" },
];

const layoutOf = (options: Partial<TreemapOptions> = {}) =>
  treemapLayout({ data: costs, x: "what", value: "cost", width: 400, height: 240, ...options });

const overlap = (a: TreemapBox, b: TreemapBox) =>
  Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > 1e-6 &&
  Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) > 1e-6;

const random = (seed: number) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;

test.each([undefined, "team"])(
  "gives each row an area in proportion to its value, without overlap, grouped by %s",
  (group) => {
    const next = random(7);
    for (let round = 0; round < 60; round += 1) {
      const count = 1 + Math.floor(next() * 200);
      const data = Array.from({ length: count }, (_, index) => ({
        what: `Row ${index}`,
        team: `Team ${Math.floor(next() * 6)}`,
        cost: 10 ** (next() * 5),
      }));
      const [width, height] = [100 + next() * 900, 100 + next() * 500];
      const { cells } = layoutOf({ data, group, width, height });
      const total = data.reduce((sum, { cost }) => sum + cost, 0);
      expect(cells).toHaveLength(count);
      for (const [index, cell] of cells.entries()) {
        const area = (cell.width * cell.height) / (width * height);
        expect(area / (cell.value / total)).toBeCloseTo(1, 6);
        expect(cell.x).toBeGreaterThanOrEqual(0);
        expect(cell.y).toBeGreaterThanOrEqual(0);
        expect(cell.x + cell.width).toBeLessThanOrEqual(width + 1e-6);
        expect(cell.y + cell.height).toBeLessThanOrEqual(height + 1e-6);
        expect(cells.slice(index + 1).some((other) => overlap(cell, other))).toBe(false);
      }
    }
  },
);

test("keeps equal cells close to square", () => {
  const data = Array.from({ length: 12 }, (_, index) => ({ what: `${index}`, cost: 1 }));
  for (const { width, height } of layoutOf({ data }).cells)
    expect(Math.max(width / height, height / width)).toBeLessThan(1.5);
});

test("holds a value that is far larger than the rest", () => {
  const data = [{ what: "All", cost: 1e18 }, ...[1, 2, 3].map((cost) => ({ what: "Bit", cost }))];
  for (const cell of layoutOf({ data }).cells)
    for (const side of [cell.x, cell.y, cell.width, cell.height, cell.tile.width])
      expect(side).toBeGreaterThanOrEqual(0);
});

test("reads groups and cells from large to small, and keeps rows without a cell in the table", () => {
  const { stops, rows, columns, groups } = layoutOf({
    group: "team",
    groupLabel: "Team",
    valueLabel: "Cost",
    shareLabel: "Share",
  });
  expect(stops.map(({ label }) => label)).toEqual(["Salaries", "Tools", "Ads", "Travel"]);
  expect(columns).toEqual(["Cost", "Share", "Team"]);
  expect(rows.map(({ label, values }) => [label, ...values.map(({ text }) => text)])).toEqual([
    ["Salaries", "420", "58.3%", "Product"],
    ["Tools", "60", "8.3%", "Product"],
    ["Ads", "200", "27.8%", "Sales"],
    ["Travel", "40", "5.6%", "Sales"],
    ["Refund", "-20", "", "Sales"],
    ["Gifts", "0", "", "Sales"],
    ["Unknown", "", "", "Sales"],
  ]);
  expect(groups).toEqual([
    { label: "Product", slot: 1, value: 480, text: "480" },
    { label: "Sales", slot: 2, value: 240, text: "240" },
  ]);
});

test("a group keeps its color when the sizes change", () => {
  const data = costs.map((row) => (row.what === "Ads" ? { ...row, cost: 900 } : row));
  const { groups } = layoutOf({ data, group: "team" });
  expect(groups.map(({ label, slot }) => [label, slot])).toEqual([
    ["Sales", 2],
    ["Product", 1],
  ]);
});

test("writes only whole words that fit their cell, and wraps them", () => {
  const data = [
    { what: "Annual conference travel", cost: 50 },
    { what: "Supercalifragilistic", cost: 5 },
    { what: "Rent", cost: 45 },
  ];
  const { cells } = layoutOf({ data, width: 200, height: 120 });
  const textsOf = (label: string) =>
    cells.find((cell) => cell.label === label)!.texts.map(({ text }) => text);
  expect(textsOf("Annual conference travel")).toEqual(["Annual", "conference", "travel", "50"]);
  expect(textsOf("Supercalifragilistic")).toEqual([]);
  expect(textsOf("Rent")).toEqual(["Rent", "45"]);
  for (const { tile, texts } of cells)
    for (const { y } of texts) expect(y).toBeLessThan(tile.y + tile.height);
});

test("finds the cell under the pointer", () => {
  const layout = layoutOf();
  for (const [index, { x, y, width, height }] of layout.cells.entries())
    expect(treemapSpot(layout, x + width / 2, y + height / 2)).toEqual({ index, at: 0 });
  expect(treemapSpot(layout, -5, 10)).toBeUndefined();
});

test("holds the table before it is measured, and nothing without a value above 0", () => {
  const { cells, rows } = layoutOf({ width: 0, height: 0 });
  expect(cells.every(({ texts }) => texts.length === 0)).toBe(true);
  expect(rows).toHaveLength(costs.length);
  expect(layoutOf({ data: [{ what: "Gifts", cost: 0 }] })).toMatchObject({ cells: [], groups: [] });
  expect(layoutOf({ data: [] }).rows).toEqual([]);
});

test("refuses more rows or groups than it can show", () => {
  const many = Array.from({ length: 201 }, (_, index) => ({ what: `${index}`, cost: 1 }));
  expect(() => layoutOf({ data: many })).toThrow(RangeError);
  expect(() => layoutOf({ data: many.slice(0, 7), group: "what" })).toThrow(RangeError);
});
