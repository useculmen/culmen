import { expect, test } from "vitest";
import { mergeText } from "./merge-text.ts";

const base = "Ship the beta on Monday";

test.each([
  ["Ship the new beta on Monday", base, "Ship the new beta on Monday"],
  [base, "Ship the beta on Friday", "Ship the beta on Friday"],
  ["Ship the new beta on Monday", "Ship the beta on Friday", "Ship the new beta on Friday"],
  ["Ship the beta on Friday", "Please ship the beta on Monday", "Please ship the beta on Friday"],
  ["Ship the beta on Monday at 9", "Ship the beta on Monday!", "Ship the beta on Monday! at 9"],
  ["Ship the beta on Friday", "Ship the beta on Sunday", "Ship the beta on Friday"],
  ["", "Ship the beta on Friday", "Ship the beta on Friday"],
  ["Ship the beta on Friday", "", "Ship the beta on Friday"],
  ["Ship the beta on Monday at 9", "", "Ship the beta on Monday at 9"],
  ["Ship the beta on Friday", "Ship the beta on Monday at 9", "Ship the beta on Friday at 9"],
  ["Ship the beta on Monday at 9", "Ship the beta on Friday", "Ship the beta on Friday at 9"],
  ["", base, ""],
  ["Ship it", "Ship it", "Ship it"],
])("mine %j and theirs %j give %j", (mine, theirs, merged) => {
  expect(mergeText(base, mine, theirs)).toBe(merged);
});

test("texts that two people start in an empty object both stay", () => {
  expect(mergeText("", "Ask Ana", "Ship it")).toBe("Ship it Ask Ana");
});

test("never cuts an emoji in two", () => {
  expect(mergeText("a 😀 b", "a 😁 b", "a 😀 b c")).toBe("a 😁 b c");
  expect(mergeText("x 😀", "x 😁", "y 😀")).toBe("y 😁");
});
