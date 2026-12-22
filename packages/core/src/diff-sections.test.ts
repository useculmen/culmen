import { describe, expect, test } from "vitest";
import { diffHunks, diffParts, diffSections, type DiffSections } from "./diff-sections.ts";
import { highlightCode, type CodeHighlighter } from "./highlight.ts";

const numbered = (from: number, to: number, sign = " ") =>
  Array.from({ length: to - from + 1 }, (_, index) => `${sign}line ${from + index}`);

const lines = numbered(1, 40, "");
const oldText = `${lines.join("\n")}\n`;
const newText = oldText.replace("line 10\n", "line ten\nline ten and a half\n");

const patch = [
  "@@ -7,7 +7,8 @@ start",
  ...numbered(7, 9),
  "-line 10",
  "+line ten",
  "+line ten and a half",
  ...numbered(11, 13),
].join("\n");

const outline = ({ sections }: DiffSections) =>
  sections.map(({ header, blocks }) => [
    header?.text ?? null,
    ...blocks.map((block) =>
      block.kind === "fold"
        ? `fold ${block.start}-${block.end}`
        : `${block.lines.length} lines from ${block.lines[0]!.text}`,
    ),
  ]);

describe("diffHunks", () => {
  test("gives each hunk the text of both sides and the line of its first change", () => {
    expect(diffHunks(patch)).toEqual([
      {
        key: expect.any(String),
        line: 10,
        before: numbered(7, 13, "").join("\n"),
        after: [
          ...numbered(7, 9, ""),
          "line ten",
          "line ten and a half",
          ...numbered(11, 13, ""),
        ].join("\n"),
      },
    ]);
  });

  test("keeps the key when lines before the hunk come or go, and changes it with the text", () => {
    const { key } = diffHunks(patch)[0]!;
    expect(diffHunks(patch.replace("-7,7 +7,8", "-107,7 +110,8"))[0]!.key).toBe(key);
    expect(diffHunks(patch.replace("+line ten\n", "+line 10.\n"))[0]!.key).not.toBe(key);
  });

  test("tells two equal hunks apart", () => {
    const keys = diffHunks("@@ -1 +1 @@\n-a\n+b\n@@ -9 +9 @@\n-a\n+b").map(({ key }) => key);
    expect(new Set(keys).size).toBe(2);
  });
});

describe("diffSections", () => {
  test("shows only what the patch holds", () => {
    expect(outline(diffSections(patch))).toEqual([
      ["@@ -7,7 +7,8 @@ start", "9 lines from line 7"],
    ]);
  });

  test.each([
    ["old", { oldText }],
    ["new", { newText }],
  ])("offers the lines around the hunks from the whole %s text", (_, file) => {
    const found = diffSections(patch, file);
    expect(outline(found)).toEqual([
      [null, "fold 1-6"],
      ["@@ -7,7 +7,8 @@ start", "9 lines from line 7", "fold 15-41"],
    ]);
    const last = found.sections[1]!.blocks[1]!.lines.at(-1);
    expect(last).toEqual({ kind: "context", text: "line 40", oldNumber: 40, newNumber: 41 });
  });

  test("counts the lines around a hunk that adds to or empties a file", () => {
    expect(outline(diffSections("@@ -2,0 +3 @@\n+new", { newText: "a\nb\nnew\nc" }))).toEqual([
      [null, "fold 1-2"],
      ["@@ -2,0 +3 @@", "1 lines from new", "fold 4-4"],
    ]);
    expect(outline(diffSections("@@ -1 +0,0 @@\n-gone", { newText: "" }))).toEqual([
      ["@@ -1 +0,0 @@", "1 lines from gone"],
    ]);
  });

  test("leaves out a whole text that does not match the patch", () => {
    for (const text of ["other\n", `one more\n${newText}`])
      expect(diffSections(patch, { newText: text })).toEqual(diffSections(patch));
  });

  test("folds long runs of unchanged lines but keeps three beside a change", () => {
    const wide = [
      "@@ -1,40 +1,41 @@",
      ...numbered(1, 9),
      "-line 10",
      "+line ten",
      "+line ten and a half",
      ...numbered(11, 24),
      "-line 25",
      "+line 25!",
      ...numbered(26, 31),
      "-line 32",
      "+line 32!",
      ...numbered(33, 40),
    ].join("\n");
    expect(outline(diffSections(wide))).toHaveLength(1);
    expect(outline(diffSections(wide, { fold: true }))).toEqual([
      [
        "@@ -1,40 +1,41 @@",
        "fold 1-6",
        "9 lines from line 7",
        "fold 15-22",
        "16 lines from line 22",
        "fold 37-41",
      ],
    ]);
  });

  test("joins the lines after a hunk with the ones the patch leaves out", () => {
    const wide = ["@@ -1,20 +1,20 @@", "-line 1", "+line one", ...numbered(2, 20)].join("\n");
    expect(outline(diffSections(wide, { fold: true, oldText }))).toEqual([
      ["@@ -1,20 +1,20 @@", "5 lines from line 1", "fold 5-40"],
    ]);
  });
});

const partsIn = (
  text: string,
  options: Partial<Parameters<typeof diffParts>[1]> = {},
  file: Parameters<typeof diffSections>[1] = {},
) => {
  const found = diffSections(text, file);
  const { old, new: next } = diffParts(found, {
    highlight: highlightCode,
    language: "ts",
    words: false,
    ...options,
  });
  const show = (side: typeof old) =>
    [...side.values()].map((line) =>
      line.map(({ text: part, kind, changed }) => `${changed ? "*" : ""}${kind ?? ""}:${part}`),
    );
  return { old: show(old), new: show(next) };
};

const broken: CodeHighlighter = () => [{ text: "a", kind: "keyword" }];

describe("diffParts", () => {
  test("colors each side on its own, so a comment removed on one side ends there", () => {
    const found = partsIn("@@ -1,3 +1,3 @@\n-/* old\n+const a = 1;\n b\n-*/\n+c");
    expect(found.old).toEqual([["comment:/* old"], ["comment:b"], ["comment:*/"]]);
    expect(found.new[1]).toEqual([":b"]);
  });

  test("colors a string that opens before the hunk when the whole text is given", () => {
    const text = "const a = `\none\ntwo\n`;";
    const hunk = "@@ -3 +3 @@\n-2\n+two";
    expect(partsIn(hunk).new).toEqual([[":two"]]);
    expect(partsIn(hunk, {}, { newText: text }).new[2]).toEqual(["string:two"]);
  });

  test("splits code colors where the changed words start and end", () => {
    expect(partsIn('@@ -1 +1 @@\n-log("a b");\n+log("a c");', { words: true }).new).toEqual([
      ["function:log", ":(", 'string:"a ', "*string:c", 'string:"', ":);"],
    ]);
  });

  test("marks words without a language or a highlighter", () => {
    for (const options of [{ language: null }, { language: "unknown" }, { highlight: null }])
      expect(partsIn("@@ -1 +1 @@\n-a = 1\n+a = 2", { words: true, ...options })).toEqual({
        old: [[":a = ", "*:1"]],
        new: [[":a = ", "*:2"]],
      });
  });

  test("shows plain text when a highlighter loses some of it", () => {
    expect(partsIn("@@ -1 +1 @@\n-a = 1\n+a = 2", { highlight: broken })).toEqual({
      old: [],
      new: [],
    });
  });
});
