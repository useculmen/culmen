import { expect, test } from "vitest";
import { createPatch } from "./create-patch.ts";
import { parseDiff } from "./diff.ts";

const numbered = (count: number) =>
  Array.from({ length: count }, (_, index) => `line ${index + 1}`);

const textOf = (lines: readonly string[]) => lines.map((line) => `${line}\n`).join("");

test("writes one hunk for changes that are close and two for changes that are apart", () => {
  const before = numbered(30);
  const after = before.with(4, "five").with(24, "twenty-five").toSpliced(6, 1);
  expect(createPatch(textOf(before), textOf(after))).toBe(
    [
      "@@ -2,9 +2,8 @@",
      " line 2",
      " line 3",
      " line 4",
      "-line 5",
      "+five",
      " line 6",
      "-line 7",
      " line 8",
      " line 9",
      " line 10",
      "@@ -22,7 +21,7 @@",
      " line 22",
      " line 23",
      " line 24",
      "-line 25",
      "+twenty-five",
      " line 26",
      " line 27",
      " line 28",
      "",
    ].join("\n"),
  );
});

test("a new file, an empty file and an equal text", () => {
  expect(createPatch("", "a\nb\n")).toBe("@@ -0,0 +1,2 @@\n+a\n+b\n");
  expect(createPatch("a\n", "")).toBe("@@ -1,1 +0,0 @@\n-a\n");
  expect(createPatch("a\n", "a\n")).toBe("");
});

test("says when a side does not end its last line", () => {
  expect(createPatch("a", "a\n")).toBe("@@ -1,1 +1,1 @@\n-a\n\\ No newline at end of file\n+a\n");
});

test("the patch holds both sides, whatever changed", () => {
  let seed = 7;
  const next = (below: number) => (seed = (seed * 48_271) % 2_147_483_647) % below;
  const some = () => Array.from({ length: next(12) }, () => "abc"[next(3)]!);
  for (let round = 0; round < 500; round += 1) {
    const before = some();
    const after = some();
    const patch = createPatch(textOf(before), textOf(after));
    if (patch === "") {
      expect(after).toEqual(before);
      continue;
    }
    const { lines } = parseDiff(patch);
    for (const { oldNumber, newNumber, text } of lines) {
      if (oldNumber !== undefined) expect(before[oldNumber - 1]).toBe(text);
      if (newNumber !== undefined) expect(after[newNumber - 1]).toBe(text);
    }
    const removed = new Set(
      lines.flatMap(({ kind, oldNumber }) => (kind === "remove" ? [oldNumber! - 1] : [])),
    );
    const added = new Set(
      lines.flatMap(({ kind, newNumber }) => (kind === "add" ? [newNumber! - 1] : [])),
    );
    expect(before.filter((_, index) => !removed.has(index))).toEqual(
      after.filter((_, index) => !added.has(index)),
    );
  }
});

test("two long texts with nothing in common are replaced whole, in good time", () => {
  const before = numbered(20_000);
  const after = before.map((line) => `new ${line}`);
  const start = performance.now();
  const { additions, deletions } = parseDiff(createPatch(textOf(before), textOf(after)));
  expect([additions, deletions]).toEqual([20_000, 20_000]);
  expect(performance.now() - start).toBeLessThan(2000);
});
