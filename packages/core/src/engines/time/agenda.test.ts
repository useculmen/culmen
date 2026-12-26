import { expect, test } from "vitest";
import { schedulerMessages } from "../../messages/scheduler.ts";
import { translateGroup } from "../../translate.ts";
import {
  agendaDates,
  describeAgendaTime,
  formatEvents,
  formatPeriod,
  layoutAgenda,
  shownAgenda,
  stepDate,
  type ScheduledEvent,
} from "./index.ts";

const berlin = { timeZone: "Europe/Berlin" };
const format = formatEvents({ ...berlin, locale: "en" });
const t = translateGroup(schedulerMessages, "en");

const agenda = (events: ScheduledEvent[], from: string, days?: number) =>
  layoutAgenda(events, agendaDates(from, days), berlin);

const lines = (events: ScheduledEvent[], from: string, days?: number) =>
  agenda(events, from, days).map(({ date, rows }) => [
    date.slice(5),
    ...rows.map((row) => `${describeAgendaTime(format, row.event, row, t)} ${row.event.title}`),
  ]);

test("the agenda counts its days from the date, over a month and a year", () => {
  expect(agendaDates("2027-12-29")).toEqual([
    "2027-12-29",
    "2027-12-30",
    "2027-12-31",
    "2028-01-01",
    "2028-01-02",
    "2028-01-03",
    "2028-01-04",
  ]);
  expect(agendaDates("2028-02-28", 3)).toEqual(["2028-02-28", "2028-02-29", "2028-03-01"]);
  expect(agendaDates("2027-03-22", 0)).toEqual(["2027-03-22"]);
  expect(agendaDates("soon")).toEqual([]);
});

test("Previous and Next step by the days that show, and the period names them", () => {
  expect(stepDate("agenda", "2027-03-22", 1, 14)).toBe("2027-04-05");
  expect(stepDate("agenda", "2027-03-22", -1, 3)).toBe("2027-03-19");
  const dates = agendaDates("2027-03-22", 3);
  expect(formatPeriod("agenda", "2027-03-22", dates, "en")).toBe("March 22 – 24, 2027");
});

test("a day starts with its whole days, then goes by time", () => {
  const events = [
    { id: "late", title: "Late", start: "2027-03-22T15:00", end: "2027-03-22T16:00" },
    { id: "long", title: "Long", start: "2027-03-22T09:00", end: "2027-03-22T11:00" },
    { id: "short", title: "Short", start: "2027-03-22T08:00Z", end: "2027-03-22T08:30Z" },
    { id: "fair", title: "Fair", start: "2027-03-22", end: "2027-03-22" },
  ];
  expect(lines(events, "2027-03-22", 1)).toEqual([
    [
      "03-22",
      "All day Fair",
      "9:00 – 9:30 AM Short",
      "9:00 – 11:00 AM Long",
      "3:00 – 4:00 PM Late",
    ],
  ]);
});

test("an event shows under each day that it touches, with its times of that day", () => {
  const events = [
    { id: "trip", title: "Trip", start: "2027-03-22T22:00", end: "2027-03-24T06:00" },
    { id: "night", title: "Night", start: "2027-03-23T20:00", end: "2027-03-24T00:00" },
  ];
  expect(lines(events, "2027-03-22", 4)).toEqual([
    ["03-22", "From 10:00 PM Trip"],
    ["03-23", "All day Trip", "8:00 PM – 12:00 AM Night"],
    ["03-24", "Until 6:00 AM Trip"],
    ["03-25"],
  ]);
  expect(lines(events, "2027-03-24", 1)).toEqual([["03-24", "Until 6:00 AM Trip"]]);
});

test("the day on which the clock changes keeps its events", () => {
  const events = [
    { id: "a", title: "Before", start: "2027-03-28T01:30", end: "2027-03-28T03:30" },
    { id: "b", title: "After", start: "2027-03-28T23:00", end: "2027-03-28T23:30" },
  ];
  expect(lines(events, "2027-03-28", 2)).toEqual([
    ["03-28", "1:30 – 3:30 AM Before", "11:00 – 11:30 PM After"],
    ["03-29"],
  ]);
});

test("empty days are left out but today stays, and an empty range has no days", () => {
  const events = [
    { id: "call", title: "Call", start: "2027-03-24T09:00", end: "2027-03-24T10:00" },
    { id: "odd", title: "Odd", start: "soon", end: "later" },
  ];
  const shown = (from: string, today?: string) =>
    shownAgenda(agenda(events, from), today).map(({ date, rows }) => [date, rows.length]);
  expect(shown("2027-03-22")).toEqual([["2027-03-24", 1]]);
  expect(shown("2027-03-22", "2027-03-23")).toEqual([
    ["2027-03-23", 0],
    ["2027-03-24", 1],
  ]);
  expect(shown("2027-03-22", "2027-05-01")).toEqual([["2027-03-24", 1]]);
  expect(shown("2027-04-01", "2027-04-02")).toEqual([]);
});
