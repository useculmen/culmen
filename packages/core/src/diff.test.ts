import { expect, test } from "vitest";
import { parseDiff } from "./diff.ts";

const patch = `diff --git a/src/retry.ts b/src/retry.ts
index 1a2b3c4..5d6e7f8 100644
--- a/src/retry.ts
+++ b/src/retry.ts
@@ -10,4 +10,5 @@ export async function retry(run) {
   for (let attempt = 0; attempt < 3; attempt++) {
-    await run();
+    const result = await run();
+    if (result.ok) return result;
   }
\\ No newline at end of file
`;

test("numbers each line on the side it belongs to and counts the changes", () => {
  expect(parseDiff(patch)).toEqual({
    additions: 2,
    deletions: 1,
    lines: [
      { kind: "hunk", text: "@@ -10,4 +10,5 @@ export async function retry(run) {" },
      {
        kind: "context",
        text: "  for (let attempt = 0; attempt < 3; attempt++) {",
        oldNumber: 10,
        newNumber: 10,
      },
      { kind: "remove", text: "    await run();", oldNumber: 11 },
      { kind: "add", text: "    const result = await run();", newNumber: 11 },
      { kind: "add", text: "    if (result.ok) return result;", newNumber: 12 },
      { kind: "context", text: "  }", oldNumber: 12, newNumber: 13 },
    ],
  });
});

test("restarts the numbers at each hunk and skips the headers of a second file", () => {
  const { lines } = parseDiff(
    "@@ -1 +1 @@\n-a\n+b\ndiff --git a/x b/x\n--- a/x\n+++ b/x\n@@ -40,2 +40,2 @@\n c\n-d\n+e",
  );
  expect(lines.map((line) => [line.kind, line.oldNumber, line.newNumber])).toEqual([
    ["hunk", undefined, undefined],
    ["remove", 1, undefined],
    ["add", undefined, 1],
    ["hunk", undefined, undefined],
    ["context", 40, 40],
    ["remove", 41, undefined],
    ["add", undefined, 41],
  ]);
});

test("returns nothing for text that has no hunk", () => {
  expect(parseDiff("not a diff")).toEqual({ lines: [], additions: 0, deletions: 0 });
});
