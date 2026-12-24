import { describe, expect, test } from "vitest";
import { followEdit, spaceDictation, wordsAfter } from "./dictation.ts";

describe("followEdit", () => {
  const before = "Fix the retry now";
  const dictation = { range: { start: 4, end: 13 }, kept: 0 };
  const follow = (after: string) => followEdit(dictation, "the retry", before, after);

  test.each([
    ["before it", "Please Fix the retry now", { range: { start: 11, end: 20 }, kept: 0 }],
    ["after it", "Fix the retry right now", dictation],
    ["right after it", "Fix the retry, now", dictation],
    ["inside it", "Fix the upload retry now", { range: { start: 20, end: 20 }, kept: 2 }],
    ["over its end", "Fix the later", { range: { start: 13, end: 13 }, kept: 2 }],
    ["over all of it", "", { range: { start: 0, end: 0 }, kept: 2 }],
  ])("keeps its place after an edit %s", (_, after, expected) => {
    expect(follow(after)).toEqual(expected);
  });

  test.each([
    ["Fix the retry", "Fix now the retry", { start: 7, end: 17 }],
    ["the retry", "today the retry", { start: 6, end: 15 }],
  ])("sees typing right before it that starts with the same letter", (text, after, range) => {
    const start = text.lastIndexOf(" the retry");
    const from = Math.max(start, 0);
    expect(
      followEdit({ range: { start: from, end: text.length }, kept: 0 }, "the retry", text, after),
    ).toEqual({ range, kept: 0 });
  });

  test("moves an empty place behind what is typed there", () => {
    expect(followEdit({ range: { start: 3, end: 3 }, kept: 0 }, "", "Fix", "Fix it")).toEqual({
      range: { start: 6, end: 6 },
      kept: 0,
    });
  });
});

test.each([
  ["Fix the retry. Then test it", 3, "Then test it"],
  ["Fix the", 3, ""],
  [" Fix the ", 0, "Fix the"],
  ["修复上传。然后测试", 3, "然后测试"],
])("finds the words of %j after the first %i", (text, count, rest) => {
  expect(wordsAfter(text, count)).toBe(rest);
});

test.each([
  ["Fix the.", { start: 7, end: 7 }, " retry"],
  ["Fix now", { start: 4, end: 4 }, "retry "],
  ["", { start: 0, end: 0 }, "retry"],
])("puts spaces around a word in %j where one is needed", (around, range, expected) => {
  expect(spaceDictation("retry", around, range)).toBe(expected);
});
