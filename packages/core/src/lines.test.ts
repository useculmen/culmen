import { expect, test } from "vitest";
import { highlightCode } from "./highlight.ts";
import { parseAnsi } from "./ansi.ts";
import { foldedLength, lineNumberDigits, splitLines } from "./lines.ts";

const text = (lines: { text: string }[][]) =>
  lines.map((line) => line.map((part) => part.text).join(""));

test("splits at newlines and keeps each one with its line", () => {
  expect(text(splitLines([{ text: "a\n\nb" }, { text: "c\nd" }]))).toEqual([
    "a\n",
    "\n",
    "bc\n",
    "d",
  ]);
});

test("loses no character and adds no line after a final newline", () => {
  expect(text(splitLines([{ text: "a\r\nb\n" }]))).toEqual(["a\r\n", "b\n"]);
  expect(splitLines([{ text: "" }])).toEqual([]);
});

test("keeps the kind of a token that spans lines", () => {
  const lines = splitLines(highlightCode("/* a\nb */\nx = `c\nd`", "ts")!);
  expect(lines.map((line) => line.map((token) => token.kind))).toEqual([
    ["comment"],
    ["comment", null],
    [null, "string"],
    ["string"],
  ]);
});

test("keeps a terminal color that spans lines", () => {
  const escape = String.fromCharCode(27);
  const lines = splitLines(parseAnsi(`${escape}[31mone\ntwo${escape}[0m\nthree`));
  expect(lines.map((line) => line.map(({ color }) => color))).toEqual([
    ["red"],
    ["red", undefined],
    [undefined],
  ]);
});

test("folds only text longer than the limit", () => {
  expect([3, 4].map((total) => foldedLength(total, 3))).toEqual([undefined, 3]);
  expect([undefined, 0, -1].map((limit) => foldedLength(10, limit))).toEqual([
    undefined,
    undefined,
    undefined,
  ]);
});

test("sizes the number gutter for the last number", () => {
  expect([lineNumberDigits(1, 9), lineNumberDigits(95, 6), lineNumberDigits(1, 0)]).toEqual([
    1, 3, 1,
  ]);
});
