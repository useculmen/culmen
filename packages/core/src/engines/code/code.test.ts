import { describe, expect, test } from "vitest";
import { highlightCode } from "../../highlight.ts";
import { matchCompletions, wordBefore } from "./completions.ts";
import { indentOf, lineBreakAt, shiftLines } from "./edit.ts";
import { createCodeLines, problemRange } from "./lines.ts";

const look = { language: "sql", highlight: highlightCode, problems: [] };

describe("createCodeLines", () => {
  test("keeps the lines around an edit, and their ids", () => {
    const lines = createCodeLines();
    const before = lines("select a\nfrom b\nwhere c", look);
    const after = lines("select a\nfrom b\njoin d\nwhere c", look);
    expect(after[0]).toBe(before[0]);
    expect(after[1]).toBe(before[1]);
    expect(after[3]).toBe(before[2]);
    expect(new Set(after.map(({ id }) => id)).size).toBe(4);
    expect(lines("select a\nfrom b\njoin d\nwhere c", { ...look })).toBe(after);
  });

  test("draws a line again when a comment before it opens", () => {
    const lines = createCodeLines();
    const [, before] = lines("a\nselect", look);
    const [, after] = lines("/*\nselect", look);
    expect(before!.parts[0]!.kind).toBe("keyword");
    expect(after!.parts[0]!.kind).toBe("comment");
    expect(after!.id).toBe(before!.id);
  });

  test("keeps ids apart when equal lines come and go", () => {
    const lines = createCodeLines();
    for (const text of ["a\na\na", "a", "a\na\nb\na", "", "a\n\na", "\n\n\n"]) {
      const ids = lines(text, look).map(({ id }) => id);
      expect(new Set(ids).size).toBe(text.split("\n").length);
    }
  });

  test("cuts tokens where a problem starts and ends, and an error wins over a warning", () => {
    const [line] = createCodeLines()("select id", {
      ...look,
      problems: [
        { line: 1, column: 4, length: 4, message: "", level: "warning" },
        { line: 1, column: 8, message: "" },
        { line: 9, message: "" },
      ],
    });
    expect(line!.problem).toBe("error");
    expect(line!.parts.map(({ text, problem }) => [text, problem])).toEqual([
      ["sel", null],
      ["ect", "warning"],
      [" ", "warning"],
      ["id", "error"],
    ]);
  });
});

const marked = (place: { column?: number; length?: number }) => {
  const { start, end } = problemRange("  from usres;", { line: 1, message: "", ...place });
  return "  from usres;".slice(start, end);
};

test("problemRange covers the line, the word or the length it is given", () => {
  expect(marked({})).toBe("from usres;");
  expect(marked({ column: 8 })).toBe("usres");
  expect(marked({ column: 13 })).toBe(";");
  expect(marked({ column: 3, length: 4 })).toBe("from");
  expect(marked({ column: 99 })).toBe(";");
});

test("matchCompletions puts what starts with the word first", () => {
  expect(matchCompletions(["account", "Count", "id"], "co").map(({ label }) => label)).toEqual([
    "Count",
    "account",
  ]);
  expect(wordBefore("select c.naïve_1", 16)).toBe("naïve_1");
  expect(wordBefore("select ", 7)).toBe("");
});

describe("indentation", () => {
  test("follows the code", () => {
    expect(indentOf("a\n\tb")).toBe("\t");
    expect(indentOf("a\n    b\n        c")).toBe("    ");
    expect(indentOf("a")).toBe("  ");
  });

  test("a new line keeps it and a bracket adds a level", () => {
    expect(lineBreakAt("  a", 3, 3)).toEqual({ before: "\n  ", after: "" });
    expect(lineBreakAt("a (", 3, 3)).toEqual({ before: "\n  ", after: "" });
    expect(lineBreakAt("a {}", 3, 3)).toEqual({ before: "\n  ", after: "\n" });
  });

  test("shifts the lines of a selection, but not one it only touches", () => {
    const { from, to, text, start, end } = shiftLines("a\n\nb\nc", 0, 5, false);
    expect([from, to, text, start, end]).toEqual([0, 4, "  a\n\n  b", 2, 9]);
    expect(shiftLines(" a", 2, 2, true)).toMatchObject({ text: "a", start: 1, end: 1 });
  });
});
