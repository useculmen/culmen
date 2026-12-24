import { expect, test } from "vitest";
import type { FilterRule } from "../../filter.ts";
import { gridViewText } from "./view-text.ts";
import type { GridColumn } from "./view.ts";

const columns: GridColumn<object>[] = [
  { key: "status", header: "Status", options: [{ value: "todo", label: "To do" }, "Done"] },
  { key: "due", header: "Due", type: "date", bands: ["Dates"] },
  { key: "points", header: "Points", type: "number" },
];

const todo: FilterRule = { key: "status", operator: "is", values: ["todo"] };

const big: FilterRule = { key: "points", operator: "at-least", values: ["5"] };

const mine = { filters: [todo], sorts: [], groupBy: null };

const text = gridViewText(columns, { views: [{ label: "My work", ...mine }] });

test("says the filters, the sorting and the groups with the words of the columns", () => {
  expect(
    text({
      filters: [todo, big],
      sorts: [{ key: "due", direction: "descending" }],
      groupBy: "status",
    }),
  ).toBe(
    "Status is To do. Points is at least 5. Sorted by Dates, Due, descending. Grouped by Status",
  );
});

test("names a saved view, also when the view holds more than its arrangement", () => {
  expect(text({ ...mine, view: "mine" } as typeof mine)).toBe("My work");
});

test("says that a view without any arrangement shows all rows", () => {
  expect(text({ filters: [], sorts: [], groupBy: null })).toBe("All rows");
});

test("says whether all or any rules of a group must match, and names an unknown column by its key", () => {
  const unknown: FilterRule = { key: "team", operator: "empty", values: [] };
  expect(text({ ...mine, filters: [{ match: "any", rules: [big, unknown] }] })).toBe(
    "Points is at least 5 or team is empty",
  );
});

const inner = (match: "all" | "any", ...rules: FilterRule[]) => ({ match, rules });

const say = (rule: FilterRule) => text({ ...mine, filters: [rule] });

test("keeps nested groups apart, and leaves out a rule that has no value yet", () => {
  const unfilled: FilterRule = { key: "points", operator: "is", values: [""] };
  expect(say(inner("all", inner("any", todo, big), big))).toBe(
    "(Status is To do or Points is at least 5) and Points is at least 5",
  );
  expect(say(inner("any", todo, inner("all", big, unfilled), inner("any", unfilled)))).toBe(
    "Status is To do or Points is at least 5",
  );
});
