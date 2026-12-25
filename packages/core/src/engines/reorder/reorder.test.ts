import { expect, test } from "vitest";
import {
  dropTreeItem,
  dropZone,
  moveItem,
  moveTreeItem,
  stepTreeItem,
  type ListMoveRequest,
  type TreeMoveRequest,
} from "./index.ts";

const list = ["a", "b", "c", "d"].map((id) => ({ id }));

const moved = (request: ListMoveRequest) =>
  moveItem(list, request)
    ?.items.map(({ id }) => id)
    .join("");

test.each<[ListMoveRequest, string | undefined]>([
  [{ item: "a", index: 2 }, "bcad"],
  [{ item: "a" }, "bcda"],
  [{ item: "a", index: 99 }, "bcda"],
  [{ item: "d", index: -3 }, "dabc"],
  [{ item: "d", index: Number.NaN }, "dabc"],
  [{ item: "c", index: 0.9 }, "cabd"],
  [{ item: "a", before: "d" }, "bcad"],
  [{ item: "a", after: "d" }, "bcda"],
  [{ item: "d", before: "a", after: "c" }, "dabc"],
  [{ item: "b", index: 1 }, undefined],
  [{ item: "b", before: "c" }, undefined],
  [{ item: "b", after: "a" }, undefined],
  [{ item: "d" }, undefined],
  [{ item: "x" }, undefined],
  [{ item: "a", before: "x" }, undefined],
  [{ item: "a", before: "a" }, undefined],
])("a list turns %j into %s", (request, order) => {
  expect(moved(request)).toBe(order);
});

test("a list move names both neighbors, keeps each item and can be undone", () => {
  const { items, move } = moveItem(list, { item: "b", index: 2 })!;
  expect(move).toEqual({ item: "b", from: 1, to: 2, before: "d", after: "c" });
  expect(items.every((item) => list.includes(item))).toBe(true);
  expect(moveItem(items, { item: move.item, index: move.from })!.items).toEqual(list);
  expect(moveItem(list, { item: "b", index: 0 })!.move).toEqual({
    item: "b",
    from: 1,
    to: 0,
    before: "a",
  });
  expect(list.map(({ id }) => id).join("")).toBe("abcd");
});

interface Node {
  value: string;
  children?: Node[];
}

const leaf = (value: string): Node => ({ value });

const tree: Node[] = [
  {
    value: "docs",
    children: [{ value: "guides", children: [leaf("intro"), leaf("setup")] }, leaf("faq")],
  },
  { value: "src", children: [leaf("app")] },
  leaf("readme"),
];

const draw = (items: readonly Node[]): string =>
  items.map(({ value, children }) => (children ? `${value}(${draw(children)})` : value)).join(" ");

const movedTree = (request: TreeMoveRequest | undefined) => {
  const result = request && moveTreeItem(tree, request);
  return result && draw(result.items);
};

test.each<[TreeMoveRequest, string | undefined]>([
  [{ item: "readme", parent: null, index: 0 }, "readme docs(guides(intro setup) faq) src(app)"],
  [{ item: "faq", parent: "docs", index: 0 }, "docs(faq guides(intro setup)) src(app) readme"],
  [{ item: "intro", parent: "guides" }, "docs(guides(setup intro) faq) src(app) readme"],
  [{ item: "app", parent: "guides", index: 1 }, "docs(guides(intro app setup) faq) src() readme"],
  [{ item: "app", parent: "readme" }, "docs(guides(intro setup) faq) src() readme(app)"],
  [
    { item: "guides", parent: "src", before: "app" },
    "docs(faq) src(guides(intro setup) app) readme",
  ],
  [
    { item: "guides", parent: null, after: "docs" },
    "docs(faq) guides(intro setup) src(app) readme",
  ],
  [
    { item: "setup", parent: "docs", after: "guides" },
    "docs(guides(intro) setup faq) src(app) readme",
  ],
  [{ item: "faq", parent: "docs" }, undefined],
  [{ item: "faq", parent: "docs", index: 1 }, undefined],
  [{ item: "docs", parent: "docs" }, undefined],
  [{ item: "docs", parent: "guides" }, undefined],
  [{ item: "docs", parent: "intro" }, undefined],
  [{ item: "x", parent: null }, undefined],
  [{ item: "faq", parent: "x" }, undefined],
  [{ item: "faq", parent: "src", before: "intro" }, undefined],
])("a tree turns %j into %s", (request, result) => {
  expect(movedTree(request)).toBe(result);
});

test("a tree move names both places and can be undone", () => {
  const { items, move } = moveTreeItem(tree, { item: "guides", parent: "src", index: 0 })!;
  expect(move).toEqual({
    item: "guides",
    from: { parent: "docs", index: 0 },
    to: { parent: "src", index: 0 },
    before: "app",
  });
  expect(moveTreeItem(items, { item: move.item, ...move.from })!.items).toEqual(tree);
  expect(moveTreeItem(tree, { item: "faq", parent: null, index: 1 })!.move).toEqual({
    item: "faq",
    from: { parent: "docs", index: 1 },
    to: { parent: null, index: 1 },
    before: "src",
    after: "docs",
  });
});

test("a tree move keeps every node outside the two branches it touches", () => {
  const [docs, src, readme] = tree;
  const { items } = moveTreeItem(tree, { item: "app", parent: "docs" })!;
  expect(items[0]!.children![0]).toBe(docs!.children![0]);
  expect(items[0]!.children![1]).toBe(docs!.children![1]);
  expect(items[0]!.children![2]).toBe(src!.children![0]);
  expect(items[1]!.children).toEqual([]);
  expect(items[2]).toBe(readme);
  expect(moveTreeItem(tree, { item: "faq", parent: "docs", index: 0 })!.items[1]).toBe(src);
});

test.each([
  ["src", "up", "src(app) docs(guides(intro setup) faq) readme"],
  ["src", "down", "docs(guides(intro setup) faq) readme src(app)"],
  ["src", "in", "docs(guides(intro setup) faq src(app)) readme"],
  ["readme", "in", "docs(guides(intro setup) faq) src(app readme)"],
  ["faq", "in", "docs(guides(intro setup faq)) src(app) readme"],
  ["intro", "out", "docs(guides(setup) intro faq) src(app) readme"],
  ["guides", "out", "docs(faq) guides(intro setup) src(app) readme"],
  ["docs", "up", undefined],
  ["docs", "in", undefined],
  ["docs", "out", undefined],
  ["readme", "down", undefined],
  ["faq", "down", undefined],
  ["x", "up", undefined],
] as const)("%s steps %s to %s", (item, step, result) => {
  expect(movedTree(stepTreeItem(tree, item, step))).toBe(result);
});

test.each([
  ["readme", "docs", "before", true, "readme docs(guides(intro setup) faq) src(app)"],
  ["readme", "docs", "after", true, "docs(readme guides(intro setup) faq) src(app)"],
  ["readme", "docs", "after", false, "docs(guides(intro setup) faq) readme src(app)"],
  ["readme", "docs", "inside", false, "docs(guides(intro setup) faq readme) src(app)"],
  ["readme", "faq", "after", true, "docs(guides(intro setup) faq readme) src(app)"],
  ["app", "readme", "inside", false, "docs(guides(intro setup) faq) src() readme(app)"],
  ["docs", "docs", "inside", true, undefined],
  ["docs", "intro", "before", false, undefined],
  ["src", "docs", "after", false, undefined],
  ["guides", "docs", "after", true, undefined],
  ["faq", "docs", "inside", true, undefined],
  ["readme", "x", "before", false, undefined],
  ["x", "readme", "before", false, undefined],
] as const)("%s dropped on %s, %s (open: %s), gives %s", (item, target, zone, isOpen, result) => {
  expect(movedTree(dropTreeItem(tree, item, target, zone, isOpen))).toBe(result);
});

const zonesOf = (takesInside: boolean) =>
  [0, 9, 10, 19, 20, 29, 30, 39].map((offset) => dropZone(offset, 40, takesInside).slice(0, 1));

test("the middle half of a row that takes items is inside it, and other rows split in two", () => {
  expect(zonesOf(true).join("")).toBe("bbiiiiaa");
  expect(zonesOf(false).join("")).toBe("bbbbaaaa");
});
