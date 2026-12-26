import { expect, test } from "vitest";
import { groupText, ungroupText } from "./text-groups.ts";

test.each([
  ["DE89370400440532013000", 4, "DE89 3704 0044 0532 0130 00"],
  ["4242424242424242", 4, "4242 4242 4242 4242"],
  ["378282246310005", [4, 6, 5], "3782 822463 10005"],
  ["1234567890", [2, 3], "12 345 678 90"],
  ["12 34\u00a05\u202f6\t78", 4, "1234 5678"],
  ["1234", 4, "1234"],
  ["12345", 4, "1234 5"],
  ["", 4, ""],
  ["\u{1d7d8}\u{1d7d9}\u{1d7da}", 2, "\u{1d7d8}\u{1d7d9} \u{1d7da}"],
  ["12345", 0, "12345"],
  ["12345", [], "12345"],
  ["12345", [2, 0], "12345"],
  ["12345", Number.NaN, "12345"],
  ["12345", Infinity, "12345"],
])("shows %j in groups of %j", (text, groups, shown) => {
  expect(groupText(text, groups)).toBe(shown);
  expect(groupText(shown, groups)).toBe(shown);
  expect(ungroupText(shown)).toBe(ungroupText(text));
});
