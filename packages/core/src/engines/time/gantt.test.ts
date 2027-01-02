import { expect, test } from "vitest";
import {
  createWorkDays,
  dateOfDay,
  dayOf,
  freeDays,
  ganttRange,
  ganttTicks,
  linkPath,
  nextCell,
  planTasks,
  shownTasks,
} from "./index.ts";

const day = (date: string) => dayOf(date)!;
const span = (start: string, end: string) => ({ start: day(start), end: day(end) });
const dates = ({ start, end }: { start: number; end: number }) => [
  dateOfDay(start),
  dateOfDay(end),
];

const at = (row: number, start: number, end: number) => ({
  row,
  span: { start, end },
  milestone: false,
});

test("the range has room before and after the plan, on whole weeks or months", () => {
  const plan = span("2027-03-03", "2027-04-20");
  expect(dates(ganttRange(plan, "week", 0))).toEqual(["2027-02-22", "2027-06-14"]);
  expect(dates(ganttRange(plan, "week", 0, 0))).toEqual(["2027-02-21", "2027-06-13"]);
  expect(dates(ganttRange(plan, "month", 0))).toEqual(["2027-02-01", "2027-08-01"]);
  expect(dates(ganttRange(undefined, "day", day("2027-03-03")))).toEqual([
    "2027-02-22",
    "2027-03-29",
  ]);
});

test("ticks begin at the edge of their period, also when the view starts inside it", () => {
  const within = span("2027-03-10", "2027-04-10");
  const week = ganttTicks(within, "week", { locale: "en-US" });
  expect(week.major.map(({ label }) => label)).toEqual(["March 2027", "April 2027"]);
  expect(week.minor.map(({ key }) => key)).toEqual([
    "2027-03-08",
    "2027-03-15",
    "2027-03-22",
    "2027-03-29",
    "2027-04-05",
  ]);
  const month = ganttTicks(within, "month", { locale: "en-US" });
  expect(month.major.map(({ label }) => label)).toEqual(["2027"]);
  expect(month.minor.map(({ label }) => label)).toEqual(["Mar", "Apr"]);
});

test("free days next to each other are one span", () => {
  const { works } = createWorkDays({ workdays: [1, 2, 3, 4, 5], holidays: ["2027-03-08"] });
  expect(freeDays(span("2027-03-01", "2027-03-14"), works).map(dates)).toEqual([
    ["2027-03-06", "2027-03-09"],
    ["2027-03-13", "2027-03-14"],
  ]);
});

test("a closed task hides everything under it, at any depth", () => {
  const { rows } = planTasks([
    { id: "a", label: "A" },
    { id: "b", label: "B", parent: "a" },
    { id: "c", label: "C", parent: "b", start: "2027-03-01" },
    { id: "d", label: "D", start: "2027-03-01" },
  ]);
  const shown = (...closed: string[]) =>
    shownTasks(rows, new Set(closed)).map(({ task }) => task.id);
  expect(shown("a", "b")).toEqual(["a", "d"]);
  expect(shown("b")).toEqual(["a", "b", "d"]);
  expect(shown("d")).toEqual(["a", "b", "c", "d"]);
});

test("a link goes straight across, drops onto the next day, or turns back", () => {
  expect(linkPath(at(0, 0, 2), at(1, 4, 6), "week", 0)).toBe("M28 20H46V60H54");
  expect(linkPath(at(0, 0, 2), at(1, 2, 6), "week", 0)).toBe("M28 20h5V47");
  expect(linkPath(at(0, 0, 4), at(1, 1, 6), "week", 0)).toBe("M56 20h6V40H4V60H12");
});

test("keys stop at the edges of the chart", () => {
  const size = { rows: 10, columns: 4, page: 5, jump: false };
  expect(nextCell({ row: 8, column: 0 }, "PageDown", size)).toEqual({ row: 9, column: 0 });
  expect(nextCell({ row: 0, column: 3 }, "ArrowRight", size)).toEqual({ row: 0, column: 3 });
  expect(nextCell({ row: 4, column: 2 }, "End", { ...size, jump: true })).toEqual({
    row: 9,
    column: 3,
  });
  expect(nextCell({ row: 4, column: 2 }, "Tab", size)).toBeUndefined();
});

test("labels a Gregorian month with its own name in Persian", () => {
  const start = Date.UTC(2027, 0, 1) / 86_400_000;
  const { major, minor } = ganttTicks({ start, end: start + 2 }, "day", { locale: "fa-IR" });
  expect(major.map(({ label }) => label)).toEqual(["ژانویهٔ ۲۰۲۷"]);
  expect(minor.map(({ label }) => label)).toEqual(["۱", "۲"]);
});
