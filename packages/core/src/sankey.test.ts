import { expect, test } from "vitest";
import { wordsWidth } from "./chart-words.ts";
import { sankeyLayout, sankeySpot, type SankeyLayout, type SankeyOptions } from "./sankey.ts";

const visits = [
  { from: "Search", to: "Product", people: 500 },
  { from: "Ads", to: "Product", people: 200 },
  { from: "Search", to: "Left", people: 300 },
  { from: "Product", to: "Checkout", people: 260 },
  { from: "Product", to: "Left", people: 440 },
  { from: "Ads", to: "Checkout", people: 0 },
  { from: "Ads", to: "Checkout" },
];

const layoutOf = (options: Partial<SankeyOptions> = {}) =>
  sankeyLayout({
    data: visits,
    source: "from",
    target: "to",
    value: "people",
    width: 480,
    height: 256,
    ...options,
  });

const random = (seed: number) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;

const randomFlows = (next: () => number) => {
  const names = Array.from({ length: 3 + Math.floor(next() * 12) }, (_, at) => `Stage ${at}`);
  return Array.from({ length: 2 + Math.floor(next() * 30) }, () => {
    const from = Math.floor(next() * (names.length - 1));
    const to = from + 1 + Math.floor(next() * (names.length - from - 1));
    return { from: names[from], to: names[to], people: 1 + next() * 100 };
  });
};

const layouts = () => {
  const next = random(11);
  return Array.from({ length: 200 }, () =>
    layoutOf({ data: randomFlows(next), width: 260 + next() * 700, height: 160 + next() * 300 }),
  );
};

const total = (flows: readonly { width: number }[]) =>
  flows.reduce((sum, { width }) => sum + width, 0);

const boxesOf = ({ nodes }: SankeyLayout) =>
  nodes.flatMap(({ id, texts }) =>
    texts.map(({ text, x, y, anchor }) => {
      const width = wordsWidth(text);
      const left = anchor === "start" ? x : x - width;
      return { id, text, left, right: left + width, top: y - 11, bottom: y + 3 };
    }),
  );

test("puts each node after everything that flows into it", () => {
  const { nodes } = layoutOf();
  expect(Object.fromEntries(nodes.map(({ id, column }) => [id, column]))).toEqual({
    Search: 0,
    Ads: 0,
    Product: 1,
    Left: 2,
    Checkout: 2,
  });
});

test("makes the flows of a node as wide together as the node is high", () => {
  for (const { nodes, flows, height } of [layoutOf(), ...layouts()])
    for (const node of nodes) {
      const leaving = total(flows.filter(({ source }) => source === node.id));
      const arriving = total(flows.filter(({ target }) => target === node.id));
      expect(node.height).toBeCloseTo(Math.max(leaving, arriving), 6);
      expect(node.y).toBeGreaterThanOrEqual(-1e-6);
      expect(node.y + node.height).toBeLessThanOrEqual(height + 1e-6);
    }
});

test("keeps the nodes of a column apart, and each flow on its two nodes", () => {
  for (const { nodes, flows } of [layoutOf(), ...layouts()]) {
    for (const [index, node] of nodes.entries())
      for (const other of nodes.slice(index + 1))
        if (node.column === other.column)
          expect(
            node.y + node.height <= other.y + 1e-6 || other.y + other.height <= node.y + 1e-6,
          ).toBe(true);
    for (const { source, target, bends, width } of flows)
      for (const [id, { y }] of [
        [source, bends[0]!],
        [target, bends.at(-1)!],
      ] as const) {
        const node = nodes.find((entry) => entry.id === id)!;
        expect(y - width / 2).toBeGreaterThanOrEqual(node.y - 1e-6);
        expect(y + width / 2).toBeLessThanOrEqual(node.y + node.height + 1e-6);
      }
  }
});

test("leads a long flow around the nodes that it passes", () => {
  for (const { nodes, flows } of [layoutOf(), ...layouts()])
    for (const { bends, width } of flows)
      for (const { x, y } of bends.slice(1, -1))
        for (const node of nodes)
          if (x >= node.x && x <= node.x + node.width)
            expect(
              y + width / 2 <= node.y + 1e-6 || y - width / 2 >= node.y + node.height - 1e-6,
            ).toBe(true);
});

test("never puts a name over another name, a node or the edge", () => {
  for (const layout of [layoutOf(), layoutOf({ width: 288 }), ...layouts()]) {
    const boxes = boxesOf(layout);
    for (const [index, box] of boxes.entries()) {
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.right).toBeLessThanOrEqual(layout.width);
      expect(box.top).toBeGreaterThanOrEqual(0);
      expect(box.bottom).toBeLessThanOrEqual(layout.height);
      const others = [
        ...boxes.slice(index + 1),
        ...layout.nodes.map(({ x, y, width, height }) => ({
          left: x,
          right: x + width,
          top: y,
          bottom: y + height,
        })),
      ];
      for (const other of others)
        expect(
          box.left < other.right &&
            other.left < box.right &&
            box.top < other.bottom &&
            other.top < box.bottom,
          box.text,
        ).toBe(false);
    }
  }
});

test("names every node of a small diagram, on a phone too", () => {
  for (const width of [480, 288])
    for (const { id, texts } of layoutOf({ width }).nodes) expect(texts[0]?.text).toBe(id);
});

test("orders the nodes of a column so that the widest flows do not cross", () => {
  const data = [
    { from: "A", to: "X", people: 1 },
    { from: "B", to: "Y", people: 1 },
    { from: "A", to: "Y", people: 10 },
    { from: "B", to: "X", people: 10 },
  ];
  const order = layoutOf({ data })
    .nodes.toSorted((a, b) => a.column - b.column || a.y - b.y)
    .map(({ id }) => id);
  expect(order).toEqual(["A", "B", "Y", "X"]);
});

test("reads the flows from left to right, with the totals of both ends", () => {
  const { stops, rows, columns } = layoutOf({ targetLabel: "To", valueLabel: "People" });
  expect(stops.map(({ label }) => label).toSorted()).toEqual([
    "Ads to Product",
    "Product to Checkout",
    "Product to Left",
    "Search to Left",
    "Search to Product",
  ]);
  expect(stops.slice(-2).every(({ label }) => label.startsWith("Product"))).toBe(true);
  const search = stops.find(({ label }) => label === "Search to Product")!;
  expect(search.values.map(({ label, text }) => `${label} ${text}`)).toEqual([
    "People 500",
    "Search in total 800",
    "Product in total 700",
  ]);
  expect(columns).toEqual(["To", "People"]);
  expect(rows).toHaveLength(visits.length);
  expect(rows.slice(-2).map(({ values }) => values.map(({ text }) => text))).toEqual([
    ["Checkout", "0"],
    ["Checkout", ""],
  ]);
});

test("finds the flow under the pointer, also where it bends", () => {
  const layout = layoutOf();
  for (const [index, { bends }] of layout.flows.entries()) {
    const [from, to] = bends as [{ x: number; y: number }, { x: number; y: number }];
    expect(sankeySpot(layout, from.x + 1, from.y)).toEqual({ index, at: 0 });
    expect(sankeySpot(layout, bends.at(-1)!.x + 4, bends.at(-1)!.y)).toEqual({ index, at: 0 });
    expect(sankeySpot(layout, (from.x + to.x) / 2, (from.y + to.y) / 2)).toBeDefined();
  }
  expect(sankeySpot(layout, -40, 10)).toBeUndefined();
});

test("runs every flow forward, also with more stages than there is room for", () => {
  const data = Array.from({ length: 24 }, (_, at) => ({
    from: `${at}`,
    to: `${at + 1}`,
    people: 1,
  }));
  const { nodes, flows } = layoutOf({ data, width: 288 });
  const step = 288 / 24;
  for (const node of nodes) expect(node.width).toBeLessThanOrEqual(step / 2);
  for (const { bends } of flows)
    for (const [at, { x }] of bends.slice(1).entries()) expect(x).toBeGreaterThan(bends[at]!.x);
});

test("refuses a loop and more flows than it can show", () => {
  const loop = [
    { from: "A", to: "B", people: 1 },
    { from: "B", to: "C", people: 1 },
    { from: "C", to: "A", people: 1 },
  ];
  expect(() => layoutOf({ data: loop })).toThrow(RangeError);
  expect(() => layoutOf({ data: [{ from: "A", to: "A", people: 1 }] })).toThrow(RangeError);
  const many = Array.from({ length: 201 }, (_, at) => ({ from: "A", to: `${at}`, people: 1 }));
  expect(() => layoutOf({ data: many })).toThrow(RangeError);
});

test("holds the table before it is measured, and nothing without a flow", () => {
  const { nodes, flows, rows } = layoutOf({ width: 0, height: 0 });
  expect(nodes.every(({ texts }) => texts.length === 0)).toBe(true);
  expect(flows.every(({ path }) => path === "")).toBe(true);
  expect(rows).toHaveLength(visits.length);
  expect(layoutOf({ data: [] })).toMatchObject({ nodes: [], flows: [], rows: [], stops: [] });
});
