import { expect, test } from "vitest";
import {
  filterText,
  isFilledFilter,
  matchesFilter,
  matchesFilters,
  removeRule,
  replaceRule,
  ruleAt,
  withFilter,
  withOperator,
  type FilterField,
  type FilterGroup,
  type FilterOperator,
} from "./filter.ts";
import { translate } from "./messages.ts";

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

const status: FilterField = {
  key: "status",
  label: "Status",
  options: ["Todo", { value: "done", label: "Done" }, "Backlog"],
};
const points: FilterField = { key: "points", label: "Points", type: "number" };
const due: FilterField = { key: "due", label: "Due", type: "date" };

const clause = (field: FilterField, operator: FilterOperator, ...values: string[]) =>
  filterText({ key: field.key, operator, values }, field, translate, "en-US");

test("a filter reads as a clause", () => {
  expect(clause(status, "is", "Todo", "done")).toBe("Status is Todo or Done");
  expect(clause(status, "is-not", "Todo", "done", "Backlog")).toBe("Status is not any of 3");
  expect(clause(points, "between", "1000", "2500")).toBe("Points is between 1,000 and 2,500");
  expect(clause(due, "at-least", "2026-12-22")).toBe("Due is on or after Dec 22, 2026");
  expect(clause(due, "empty")).toBe("Due is empty");
});

test("a new operator keeps the values it can use", () => {
  const filter = { key: "points", operator: "at-least", values: ["3"] } as const;
  const between = withOperator(filter, "between", points);
  expect(between.values).toEqual(["3", ""]);
  expect(isFilledFilter(between)).toBe(false);
  expect(withOperator(between, "at-most", points).values).toEqual(["3"]);
  const chosen = { key: "status", operator: "is", values: ["Todo", "done"] } as const;
  expect(withOperator(chosen, "is-not", status).values).toEqual(["Todo", "done"]);
});

test("a changed filter keeps its place and removes repeats of its field", () => {
  const filters = [
    { key: "status", operator: "is", values: ["Todo"] },
    { key: "points", operator: "at-least", values: ["3"] },
    { key: "status", operator: "is-not", values: ["done"] },
  ] as const;
  const next = { key: "status", operator: "is", values: ["done"] } as const;
  expect(withFilter(filters, "status", next)).toEqual([next, filters[1]]);
  expect(withFilter(filters, "points", null)).toEqual([filters[0], filters[2]]);
});

const late = { key: "status", operator: "is", values: ["Late"] } as const;
const large = { key: "total", operator: "at-least", values: ["500"] } as const;
const unfinished = { key: "total", operator: "at-least", values: [""] } as const;
const nested: FilterGroup = { match: "any", rules: [late, { match: "all", rules: [large] }] };

const rowMatches = (row: Record<string, unknown>, group: FilterGroup) =>
  matchesFilters((key) => row[key], [group]);

test("a group matches all or any of its rules, at every level", () => {
  expect(rowMatches({ status: "Late", total: 1 }, nested)).toBe(true);
  expect(rowMatches({ status: "Paid", total: 900 }, nested)).toBe(true);
  expect(rowMatches({ status: "Paid", total: 1 }, nested)).toBe(false);
  expect(rowMatches({ status: "Late", total: 1 }, { ...nested, match: "all" })).toBe(false);
});

test("a group ignores what is not finished, and matches everything when nothing is", () => {
  const empty: FilterGroup = { match: "any", rules: [unfinished, { match: "all", rules: [] }] };
  expect(rowMatches({ status: "Paid" }, empty)).toBe(true);
  expect(rowMatches({ status: "Paid" }, { match: "any", rules: [late, empty] })).toBe(false);
});

test("a rule is read, replaced and removed by its path, and an emptied group goes with it", () => {
  expect(ruleAt(nested, [1, 0])).toBe(large);
  expect(ruleAt(nested, [0, 0])).toBe(undefined);
  expect(replaceRule(nested, [1, 0], late).rules[1]).toEqual({ match: "all", rules: [late] });
  expect(removeRule(nested, [1, 0])).toEqual({ match: "any", rules: [late] });
});
