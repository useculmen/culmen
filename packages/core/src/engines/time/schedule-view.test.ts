import { describe, expect, test } from "vitest";
import {
  formatEvents,
  formatPeriod,
  layoutSchedule,
  moveEvent,
  shiftEvent,
  shownWeeks,
  stepDate,
  type ScheduledEvent,
} from "./index.ts";

const berlin = { timeZone: "Europe/Berlin" };
const week = shownWeeks("week", "2027-03-24");

const shifted = (
  event: ScheduledEvent,
  start: number,
  end: number,
  unit: "minute" | "day" = "minute",
) => {
  const request = shiftEvent(event, { start, end }, unit, berlin);
  const moved = request && moveEvent([event], request, berlin)?.events[0];
  return moved && [moved.start, moved.end];
};

test("a week starts on the chosen day and a month shows whole weeks", () => {
  expect(shownWeeks("week", "2027-03-28", 1)[0]![0]).toBe("2027-03-22");
  expect(shownWeeks("week", "2027-03-28", 0)[0]![0]).toBe("2027-03-28");
  const month = shownWeeks("month", "2027-02-10", 1);
  expect(month).toHaveLength(4);
  expect(month[0]![0]).toBe("2027-02-01");
  expect(shownWeeks("month", "2027-03-31", 1).at(-1)!.at(-1)).toBe("2027-04-04");
  expect(shownWeeks("day", "not a date")).toEqual([]);
});

test("stepping by month keeps the day, or takes the last day of a shorter month", () => {
  expect(stepDate("month", "2027-01-31", 1)).toBe("2027-02-28");
  expect(stepDate("month", "2027-01-15", -1)).toBe("2026-12-15");
  expect(stepDate("week", "2027-02-26", 1)).toBe("2027-03-05");
  expect(stepDate("day", "2027-03-01", -1)).toBe("2027-02-28");
});

describe("layout", () => {
  test("whole days and events of 24 hours are bars, and shorter ones are timed", () => {
    const { bars, timed } = layoutSchedule(
      [
        { id: "fair", title: "Fair", start: "2027-03-20", end: "2027-03-23" },
        { id: "trip", title: "Trip", start: "2027-03-24T09:00", end: "2027-03-25T09:00" },
        { id: "call", title: "Call", start: "2027-03-24T14:00Z", end: "2027-03-24T15:00Z" },
      ],
      week,
      berlin,
    );
    expect(bars).toMatchObject([
      { id: "fair", track: "2027-03-22", start: 0, end: 2, startsBefore: true, endsAfter: false },
      { id: "trip", start: 2, end: 4 },
    ]);
    expect(timed).toMatchObject([{ id: "call", track: "2027-03-24", start: 900, end: 960 }]);
  });

  test("an event past midnight has a part on each day, and one that ends at midnight does not", () => {
    const { timed } = layoutSchedule(
      [
        { id: "late", title: "Late", start: "2027-03-24T22:00", end: "2027-03-25T02:00" },
        { id: "full", title: "Full", start: "2027-03-26T22:00", end: "2027-03-27T00:00" },
      ],
      week,
      berlin,
    );
    expect(timed.map(({ id, start, end }) => [id, start, end])).toEqual([
      ["late", 1320, 1440],
      ["late@2", 0, 120],
      ["full", 1320, 1440],
    ]);
  });

  test("a part never takes the id of another event", () => {
    const late = { id: "n", title: "N", start: "2027-03-24T22:00", end: "2027-03-25T02:00" };
    const { timed } = layoutSchedule([late, { ...late, id: "n@2" }], week, berlin);
    expect(new Set(timed.map(({ id }) => id)).size).toBe(4);
  });

  test("an event with a time that cannot be read is left out", () => {
    expect(
      layoutSchedule([{ id: "x", title: "X", start: "soon", end: "later" }], week, berlin),
    ).toEqual({ bars: [], timed: [] });
  });
});

describe("shifting an event", () => {
  const late = { id: "late", title: "Late", start: "2027-03-24T22:00", end: "2027-03-25T02:00" };
  const fair = { id: "fair", title: "Fair", start: "2027-03-20", end: "2027-03-23" };

  test("moves both ends, or only the one that changed", () => {
    expect(shifted(late, 60, 60)).toEqual(["2027-03-24T23:00", "2027-03-25T03:00"]);
    expect(shifted(late, 0, 120)).toEqual(["2027-03-24T22:00", "2027-03-25T04:00"]);
    expect(shifted(late, -120, 0)).toEqual(["2027-03-24T20:00", "2027-03-25T02:00"]);
    expect(shifted(late, 1440, 1455)).toEqual(["2027-03-25T22:00", "2027-03-26T02:15"]);
    expect(shifted(late, 0, -240)).toBeUndefined();
  });

  test("whole days move by days, and an event with a clock time keeps it", () => {
    expect(shifted(fair, 1, 1, "day")).toEqual(["2027-03-21", "2027-03-24"]);
    expect(shifted(fair, 1, 2, "day")).toEqual(["2027-03-21", "2027-03-25"]);
    expect(shifted(fair, 0, -4, "day")).toBeUndefined();
    expect(shifted(late, 7, 7, "day")).toEqual(["2027-03-31T22:00", "2027-04-01T02:00"]);
    expect(shifted(late, 0, 1, "day")).toBeUndefined();
  });
});

test("times read as a person writes them, in the time zone of the calendar", () => {
  const { when, clock, day } = formatEvents({ ...berlin, locale: "en-US" });
  const call = { start: "2027-03-24T14:00Z", end: "2027-03-24T15:30Z" };
  expect(when(call)).toMatch(/^Wed, Mar 24, 3:00\s–\s4:30\sPM$/);
  expect(clock(call)).toMatch(/^3:00\s–\s4:30\sPM$/);
  expect(clock(call, false)).toMatch(/^3:00\sPM$/);
  expect(day(call)).toBe("Wed, Mar 24");
  expect(clock({ start: "2027-03-24", end: "2027-03-24" })).toBeUndefined();
  expect(when({ start: "2027-03-24", end: "2027-03-24" })).toBe("Wed, Mar 24");
  const late = { start: "2027-03-24T22:00", end: "2027-03-25T00:00" };
  expect(clock(late)).toBe("10:00 PM – 12:00 AM");
  expect(day(late)).toBe("Wed, Mar 24");
  expect(formatPeriod("month", "2027-03-24", week[0]!, "en-US")).toBe("March 2027");
});

test.each([
  ["fa-IR", "ژانویهٔ ۲۰۲۷"],
  ["th-TH", "มกราคม 2570"],
])("names a Gregorian month in %s", (locale, name) => {
  expect(formatPeriod("month", "2027-01-02", [], locale)).toBe(name);
});
