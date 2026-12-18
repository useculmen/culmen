import { describe, expect, it } from "vitest";
import { highlightCode, type CodeToken } from "./highlight.ts";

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
