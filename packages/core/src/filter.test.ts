import { expect, test } from "vitest";
import { matchesFilter, matchesFilters, type FilterOperator } from "./filter.ts";

const matches = (value: unknown, operator: FilterOperator, ...values: string[]) =>
  matchesFilter(value, { key: "field", operator, values });

test("is and is-not match any of the values", () => {
  expect(matches("Todo", "is", "Done", "Todo")).toBe(true);
  expect(matches("Todo", "is-not", "Done", "Todo")).toBe(false);
  expect(matches(["bug", "docs"], "is", "docs")).toBe(true);
  expect(matches(5, "is", "5.0")).toBe(true);
  expect(matches(true, "is", "true")).toBe(true);
  expect(matches(null, "is-not", "Done")).toBe(true);
});

test("contains ignores case", () => {
  expect(matches("Sidebar loses focus", "contains", "sideBAR")).toBe(true);
  expect(matches("Sidebar loses focus", "not-contains", "menu")).toBe(true);
  expect(matches(undefined, "contains", "undefined")).toBe(false);
});

test("bounds compare numbers as numbers and include both ends", () => {
  expect(matches(9, "at-least", "10")).toBe(false);
  expect(matches(10, "between", "10", "20")).toBe(true);
  expect(matches(20, "between", "10", "20")).toBe(true);
  expect(matches(0, "at-most", "")).toBe(false);
  expect(matches(null, "at-most", "10")).toBe(false);
});

test("a calendar date bound covers its whole day", () => {
  expect(matches("2026-12-22T18:30:00Z", "at-most", "2026-12-22")).toBe(true);
  expect(matches(new Date("2026-12-22T18:30:00Z"), "is", "2026-12-22")).toBe(true);
  expect(matches("2026-12-23", "at-most", "2026-12-22")).toBe(false);
});

test("timestamps compare as instants, and by their UTC day against a calendar date", () => {
  expect(matches("2026-12-22T02:00:00+05:30", "is", "2026-12-22")).toBe(false);
  expect(matches("2026-12-22T02:00:00+05:30", "is", "2026-12-21")).toBe(true);
  expect(matches("2026-12-22T15:00:00-05:00", "at-least", "2026-12-22T18:30:00Z")).toBe(true);
  expect(matches(new Date("2026-12-22T18:30:00Z"), "at-least", "2026-12-22T18:30:00Z")).toBe(true);
  expect(matches("2026-12-22T18:30", "is", "2026-12-22T18:30:00.000Z")).toBe(true);
});

test("text that only starts with a date stays text", () => {
  expect(matches("2026-12-22 release notes", "is", "2026-12-22")).toBe(false);
});

test("a bigint compares as a number, without losing digits", () => {
  expect(matches(10n, "at-least", "9")).toBe(true);
  expect(matches(9007199254740993n, "is", "9007199254740992")).toBe(false);
  expect(matches(10n, "at-most", "10.5")).toBe(true);
});

test("an invalid date counts as empty instead of throwing", () => {
  const invalid = new Date("never");
  expect(matches(invalid, "at-least", "2026-12-22")).toBe(false);
  expect(matches([invalid], "contains", "2026")).toBe(false);
  expect(matches(invalid, "empty")).toBe(true);
});

test("empty covers null, an empty string and an empty list, but not zero", () => {
  for (const value of [null, undefined, "", []]) expect(matches(value, "empty")).toBe(true);
  expect(matches(0, "not-empty")).toBe(true);
});

test("every complete filter must match, and an incomplete one is ignored", () => {
  const row: Record<string, unknown> = { status: "Todo", points: 3 };
  const valueOf = (key: string) => row[key];
  const status = { key: "status", operator: "is", values: ["Todo"] } as const;
  expect(
    matchesFilters(valueOf, [status, { key: "points", operator: "at-least", values: ["5"] }]),
  ).toBe(false);
  expect(
    matchesFilters(valueOf, [status, { key: "points", operator: "between", values: ["5"] }]),
  ).toBe(true);
});
