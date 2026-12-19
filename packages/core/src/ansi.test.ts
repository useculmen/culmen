import { expect, test } from "vitest";
import { parseAnsi } from "./ansi.ts";

const escape = String.fromCharCode(27);

test("returns plain text as one segment", () => {
  expect(parseAnsi("3 passed")).toEqual([{ text: "3 passed" }]);
});

test("applies colors, bold and dim until they are reset", () => {
  expect(
    parseAnsi(`${escape}[1;32mPASS${escape}[0m upload ${escape}[2m(12 ms)${escape}[22m done`),
  ).toEqual([
    { text: "PASS", color: "green", bold: true },
    { text: " upload " },
    { text: "(12 ms)", dim: true },
    { text: " done" },
  ]);
});

test("treats bright colors as their base color and resets with the default color code", () => {
  expect(parseAnsi(`${escape}[91mFAIL${escape}[39m ok`)).toEqual([
    { text: "FAIL", color: "red" },
    { text: " ok" },
  ]);
});

test("drops cursor movement, backgrounds and extended colors without losing text", () => {
  expect(
    parseAnsi(
      `${escape}[2K${escape}[1Gline ${escape}[41m${escape}[38;5;208;1mhot${escape}[38;2;1;2;3mter`,
    ),
  ).toEqual([{ text: "line " }, { text: "hot", bold: true }, { text: "ter", bold: true }]);
});
