import { describe, expect, it } from "vitest";
import { highlightCode, type CodeToken, highlightLines, languageOf } from "./highlight.ts";

const kinds = (tokens: readonly CodeToken[] | null) =>
  tokens?.filter((token) => token.kind).map((token) => `${token.kind}:${token.text}`);

describe("highlightCode", () => {
  it("marks keywords, functions, strings, numbers and comments", () => {
    expect(kinds(highlightCode('const total = sum(2, "a") // done', "ts"))).toEqual([
      "keyword:const",
      "function:sum",
      "number:2",
      'string:"a"',
      "comment:// done",
    ]);
    expect(kinds(highlightCode("def f():\n    '''doc'''\n    return None # x", "python"))).toEqual([
      "keyword:def",
      "function:f",
      "string:'''doc'''",
      "keyword:return",
      "keyword:None",
      "comment:# x",
    ]);
  });

  it("marks keys in JSON, properties in CSS and tags in HTML", () => {
    expect(kinds(highlightCode('{"on": true}', "json"))).toEqual([
      'attribute:"on"',
      "keyword:true",
    ]);
    expect(kinds(highlightCode("a { color: #fff; }", "css"))).toEqual([
      "attribute:color",
      "number:#fff",
    ]);
    expect(kinds(highlightCode('<a href="/">Go</a>', "html"))).toEqual([
      "tag:<a",
      "attribute:href",
      'string:"/"',
      "tag:>",
      "tag:</a",
      "tag:>",
    ]);
  });

  it("marks functions, cells and fields in a formula", () => {
    expect(
      kinds(highlightCode('IF([Net price] > $B$2, LOG10(a1), "a ""b""", true)', "formula")),
    ).toEqual([
      "function:IF",
      "attribute:[Net price]",
      "attribute:$B$2",
      "function:LOG10",
      "attribute:a1",
      'string:"a ""b"""',
      "keyword:true",
    ]);
  });

  it("keeps every character and returns null for an unknown language", () => {
    const code = "SELECT name FROM t WHERE id = 'x' -- one\n";
    expect(
      highlightCode(code, "SQL")!
        .map((token) => token.text)
        .join(""),
    ).toBe(code);
    expect(highlightCode(code, "brainfuck")).toBeNull();
  });
});

describe("highlightLines", () => {
  it("splits a token that spans lines and keeps blank lines", () => {
    expect(highlightLines(["/* a", "", "b */ let"], "ts", highlightCode)).toEqual([
      [{ text: "/* a", kind: "comment" }],
      [],
      [
        { text: "b */", kind: "comment" },
        { text: " ", kind: null },
        { text: "let", kind: "keyword" },
      ],
    ]);
  });
});

describe("languageOf", () => {
  it.each([
    ["src/retry.test.TS", "ts"],
    ["C:\\app\\main.py", "py"],
    ["deploy/Dockerfile", "dockerfile"],
  ])("reads the language of %s from its name", (fileName, language) => {
    expect(languageOf(fileName)).toBe(language);
  });
});
