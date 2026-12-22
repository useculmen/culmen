import { expect, test } from "vitest";
import { parseDiff } from "./diff.ts";
import { changedWords, pairLines } from "./diff-words.ts";

const marked = (old: string, next: string) => {
  const words = changedWords(old, next);
  return (
    words && [
      words.old.map(([start, end]) => old.slice(start, end)),
      words.new.map(([start, end]) => next.slice(start, end)),
    ]
  );
};

test.each([
  [
    "a word that was put in",
    "  await run();",
    "  const result = await run();",
    [],
    ["const result ="],
  ],
  ["a word that was swapped", 'version: "1.4.0",', 'version: "1.4.1",', ["0"], ["1"]],
  [
    "two places in one line",
    "retry(files, 3, wait)",
    "retry(images, 3, delay)",
    ["files", "wait"],
    ["images", "delay"],
  ],
  [
    "words next to each other as one",
    "one red small paper box",
    "one blue large paper box",
    ["red small"],
    ["blue large"],
  ],
  ["indentation", "return value;", "  return value;", [], ["  "]],
  ["whole words with accents and emoji", "prix élevé 👍🏽", "prix élevés 👍🏽", ["élevé"], ["élevés"]],
])("marks %s", (_, old, next, before, after) => {
  expect(marked(old, next)).toEqual([before, after]);
});

test.each([
  ["share only brackets", "if (ready) start();", 'import { wait } from "./wait.ts";'],
  ["are the same", "return value;", "return value;"],
  ["are blank", "", "  "],
  ["are too long to compare", `${"a ".repeat(1500)}b`, `${"a ".repeat(1500)}c`],
])("marks nothing in lines that %s", (_, old, next) => {
  expect(changedWords(old, next)).toBeNull();
});

const longLine = (name: string) => `${"same ".repeat(300)}${`${name},`.repeat(210)}end`;

test("a long line with many changes is marked as one change between its ends", () => {
  expect(marked(longLine("a"), longLine("b"))).toEqual([
    ["a,".repeat(210).slice(0, -1)],
    ["b,".repeat(210).slice(0, -1)],
  ]);
});

const rows = (patch: string) =>
  pairLines(parseDiff(`@@ -1 +1 @@\n${patch}`).lines.slice(1)).map((row) => [
    row.old?.text,
    row.new?.text,
  ]);

test("puts a removed line beside the added line that replaces it", () => {
  expect(rows(" a\n-b = 1\n+b = 2\n c")).toEqual([
    ["a", "a"],
    ["b = 1", "b = 2"],
    ["c", "c"],
  ]);
});

test("finds the replacement when lines were added before it", () => {
  expect(
    rows("-  return send(file);\n+  // Large files need more time.\n+  return send(file, slow);"),
  ).toEqual([
    [undefined, "  // Large files need more time."],
    ["  return send(file);", "  return send(file, slow);"],
  ]);
});

test("keeps the order and fills the rows that match nothing side by side", () => {
  expect(rows("-one\n-two\n-three = 3\n+1\n+three = 4\n+four")).toEqual([
    ["one", "1"],
    ["two", undefined],
    ["three = 3", "three = 4"],
    [undefined, "four"],
  ]);
});

const thirtyLines = (sign: string) =>
  Array.from({ length: 30 }, (_, index) => `${sign}${sign}${index}`).join("\n");

test("pairs a very large change line by line", () => {
  const found = rows(`${thirtyLines("-")}\n${thirtyLines("+")}`);
  expect(found).toHaveLength(30);
  expect(found[29]).toEqual(["-29", "+29"]);
});

test("pairs a block of 200,000 added lines", () => {
  expect(rows(Array.from({ length: 200_000 }, () => "+a").join("\n"))).toHaveLength(200_000);
});
