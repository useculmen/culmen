import { expect, test } from "vitest";
import {
  dateLimits,
  dateTimeParts,
  describeDateTimeProblem,
  followDraft,
  settleDateTime,
  shownDateTime,
} from "./date-time-field.ts";
import { dateTimeFieldMessages } from "./messages/date-time-field.ts";
import { translateGroup } from "./translate.ts";

const zone = "America/New_York";
const parts = (date: string | null, time: string | null, isSecond = false) => ({
  date,
  time,
  isSecond,
});

test.each([
  ["2026-10-14T04:00:00.000Z", "Asia/Kolkata", "2026-10-14", "09:30"],
  ["2026-10-14T20:00:00Z", "Asia/Kolkata", "2026-10-15", "01:30"],
  ["2026-10-14T09:30:45.120+02:00", zone, "2026-10-14", "03:30"],
  ["2026-07-01T00:00:00Z", "Australia/Lord_Howe", "2026-07-01", "10:30"],
])("shows %s in %s and reads it back", (value, timeZone, date, time) => {
  const shown = dateTimeParts(value, timeZone);
  expect(shown).toEqual(parts(date, time));
  expect(settleDateTime(shown, { timeZone }).value).toBe(
    new Date(Math.floor(Date.parse(value) / 60_000) * 60_000).toISOString(),
  );
});

test("shows nothing for a value that is no instant", () => {
  expect(dateTimeParts("tomorrow", zone)).toEqual(parts(null, null));
  expect(dateTimeParts(null, zone)).toEqual(parts(null, null));
});

test("asks for the part that is missing", () => {
  expect(settleDateTime(parts("2026-10-14", null), { timeZone: zone })).toMatchObject({
    value: null,
    problem: "noTime",
  });
  expect(settleDateTime(parts(null, "09:30"), { timeZone: zone })).toMatchObject({
    value: null,
    problem: "noDate",
  });
  expect(settleDateTime(parts(null, null), { timeZone: zone }).problem).toBeUndefined();
});

test("a time that the clocks skip has no value", () => {
  expect(settleDateTime(parts("2026-03-08", "02:30"), { timeZone: zone })).toMatchObject({
    value: null,
    problem: "skipped",
  });
  expect(settleDateTime(parts("2026-03-08", "03:00"), { timeZone: zone }).value).toBe(
    "2026-03-08T07:00:00.000Z",
  );
  expect(settleDateTime(parts("2026-03-29", "02:30"), { timeZone: zone }).value).toBe(
    "2026-03-29T06:30:00.000Z",
  );
});

test("a time that comes twice is the first one until the second is chosen", () => {
  const limits = { timeZone: zone };
  expect(settleDateTime(parts("2026-11-01", "01:30"), limits)).toEqual({
    value: "2026-11-01T05:30:00.000Z",
    problem: undefined,
    isRepeated: true,
  });
  expect(settleDateTime(parts("2026-11-01", "01:30", true), limits).value).toBe(
    "2026-11-01T06:30:00.000Z",
  );
  expect(dateTimeParts("2026-11-01T06:30:20Z", zone)).toEqual(parts("2026-11-01", "01:30", true));
  expect(dateTimeParts("2026-11-01T05:30:20Z", zone)).toEqual(parts("2026-11-01", "01:30"));
  expect(settleDateTime(parts("2026-11-01", "02:00"), limits).isRepeated).toBe(false);
});

test("limits that cross midnight hold on both days", () => {
  const limits = {
    timeZone: "Asia/Kolkata",
    min: "2026-10-14T16:30:00Z",
    max: "2026-10-14T20:30:00Z",
  };
  const problem = (date: string, time: string) => settleDateTime(parts(date, time), limits).problem;
  expect(dateLimits(limits)).toEqual({ min: "2026-10-14", max: "2026-10-15" });
  expect(problem("2026-10-14", "21:59")).toBe("tooEarly");
  expect(problem("2026-10-14", "22:00")).toBeUndefined();
  expect(problem("2026-10-15", "00:15")).toBeUndefined();
  expect(problem("2026-10-15", "02:00")).toBeUndefined();
  expect(problem("2026-10-15", "02:01")).toBe("tooLate");
  const t = translateGroup(dateTimeFieldMessages, "en-GB");
  expect(describeDateTimeProblem("tooEarly", limits, t, "en-GB")).toBe(
    "Choose 14 Oct 2026, 22:00 or later.",
  );
});

test("keeps what a person entered only while the value and the zone are the ones it gave", () => {
  const draft = { parts: parts("2026-10-14", null), reported: null, before: null, timeZone: zone };
  expect(shownDateTime(null, draft, zone)).toBe(draft.parts);
  expect(shownDateTime(null, draft, "UTC")).toEqual(parts(null, null));
  expect(shownDateTime("2026-10-14T09:30:00Z", draft, "UTC")).toEqual(parts("2026-10-14", "09:30"));
});

test("a limit with seconds allows its own minute", () => {
  const min = "2026-10-14T13:30:45.120Z";
  const limits = { timeZone: zone, min, max: min };
  expect(settleDateTime(dateTimeParts(min, zone), limits).value).toBe("2026-10-14T13:30:00.000Z");
  expect(settleDateTime(parts("2026-10-14", "09:29"), limits).problem).toBe("tooEarly");
  expect(settleDateTime(parts("2026-10-14", "09:31"), limits).problem).toBe("tooLate");
});

test("judges the day before the time is known, and says which part is wrong", () => {
  const limits = { timeZone: zone, min: "2026-10-13T13:30:00Z", max: "2026-10-20T13:30:00Z" };
  const settle = (date: string | null, time: string | null) => {
    const { problem, wrongPart } = settleDateTime(parts(date, time), limits);
    return [problem, wrongPart];
  };
  expect(settle("2026-10-12", null)).toEqual(["tooEarly", "date"]);
  expect(settle("2026-10-12", "10:00")).toEqual(["tooEarly", "date"]);
  expect(settle("2026-10-21", null)).toEqual(["tooLate", "date"]);
  expect(settle("2026-10-13", "09:00")).toEqual(["tooEarly", "time"]);
  expect(settle("2026-10-13", null)).toEqual(["noTime", "time"]);
  expect(settle(null, "09:00")).toEqual(["noDate", "date"]);
});

test("a date that cannot be read has no value", () => {
  const typed = { ...parts("2026-10-14", "09:30"), isUnreadable: true };
  expect(settleDateTime(typed, { timeZone: zone }).value).toBeNull();
});

test("forgets what a person entered once the app holds another value", () => {
  const value = "2026-10-14T13:30:00.000Z";
  const draft = {
    parts: parts("2026-10-14", null),
    reported: null,
    before: value,
    timeZone: zone,
  };
  expect(followDraft(draft, value)).toBe(draft);
  const arrived = followDraft(draft, null)!;
  expect(arrived.parts).toBe(draft.parts);
  expect(followDraft(arrived, null)).toBe(arrived);
  expect(followDraft(arrived, value)).toBeUndefined();
  expect(followDraft(draft, "2026-10-15T13:30:00.000Z")).toBeUndefined();
});
