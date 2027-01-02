import { describe, expect, test } from "vitest";
import { highlightCode } from "../../highlight.ts";
import { matchCompletions, wordBefore } from "./completions.ts";
import { indentOf, lineBreakAt, shiftLines } from "./edit.ts";
import type { CodeLine } from "./contract.ts";
import { createCodeLines, problemRange } from "./lines.ts";
import { createCodeRuns } from "./runs.ts";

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

const withoutId = (line: CodeLine) => ({ ...line, id: 0 });

test("asks a highlighter of the app again, also after it failed", () => {
  let kind: "keyword" | "error" | null = null;
  const highlight = (code: string) => {
    if (kind === "error") throw new Error("Not loaded");
    return [{ text: code, kind }];
  };
  const given = { language: "ts", highlight, problems: [] };
  const lines = createCodeLines();
  expect(lines("let", given)[0]?.parts[0]?.kind).toBeNull();
  kind = "error";
  expect(() => lines("lets", given)).toThrow("Not loaded");
  expect(() => lines("lets", given)).toThrow("Not loaded");
  kind = "keyword";
  expect(lines("lets", given)[0]?.parts[0]).toMatchObject({ text: "lets", kind: "keyword" });
});

test("takes the mark off a line when its problems are removed from the same list", () => {
  const problems = [{ line: 1, message: "Wrong" }];
  const lines = createCodeLines();
  expect(lines("a\nb", { ...look, problems })[0]?.problem).toBe("error");
  problems.pop();
  expect(lines("a\nb", { ...look, problems })[0]?.problem).toBeNull();
});

test("lines typed at the end join the run before them until it is full", () => {
  const lines = createCodeLines();
  const runs = createCodeRuns();
  let code = "a";
  for (let line = 0; line < 99; line += 1) {
    runs(lines(code, look));
    code += "\na";
  }
  expect(runs(lines(code, look)).map((run) => run.lines.length)).toEqual([32, 32, 32, 4]);
});

describe("coloring after an edit", () => {
  const pieces = [
    ..."/*`\"'\\:;{}()[]#-<>!=.$@e1a \n\n\t",
    "*/",
    "/*",
    "//",
    "--",
    '"""',
    "'''",
    "<!--",
    "-->",
    "select",
    "color",
    "\n\n  ",
    "true",
    "0x1f",
  ];
  const languages = ["ts", "py", "sql", "formula", "json", "css", "html", "unknown"];

  test.each(languages)("is what coloring all of it gives in %s", (language) => {
    let seed = 7;
    const random = (below: number) => {
      seed = (seed * 48_271) % 2_147_483_647;
      return seed % below;
    };
    const some = (most: number) =>
      Array.from({ length: random(most) }, () => pieces[random(pieces.length)]).join("");
    const lines = createCodeLines();
    let code = some(60);
    for (let edit = 0; edit < 1500; edit += 1) {
      const problems =
        random(4) === 0 ? [{ line: 1 + random(9), column: 1 + random(5), message: "" }] : [];
      const given = { language, highlight: highlightCode, problems };
      const drawn = lines(code, given).map(withoutId);
      expect(drawn).toEqual(createCodeLines()(code, given).map(withoutId));
      expect(new Set(lines(code, given).map(({ id }) => id)).size).toBe(drawn.length);
      const from = random(3) === 0 ? code.length : random(code.length + 1);
      code = code.slice(0, from) + some(4) + code.slice(from + random(code.length > 200 ? 60 : 6));
    }
  });
});
