import { afterEach, describe, expect, test, vi } from "vitest";
import { formatDate, formatList, formatNumber, subscribeClock, timeView } from "./format.ts";

const now = Date.parse("2027-01-14T12:00:00Z");
const options = { locale: "en-US", timeZone: "UTC", now };

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test.each([
  ["date", "Jan 14, 2027"],
  ["date-long", "January 14, 2027"],
  ["time", "9:30 AM"],
  ["date-time", "Jan 14, 2027, 9:30 AM"],
  ["day", "Today"],
  ["relative", "2 hours ago"],
] as const)("writes the %s style", (style, text) => {
  expect(formatDate("2027-01-14T09:30:00Z", style, options)).toBe(text);
});

test("reads a Date, a number and a text alike", () => {
  const moment = "2027-01-14T09:30:00Z";
  for (const value of [moment, new Date(moment), Date.parse(moment)])
    expect(formatDate(value, "date-time", options)).toBe("Jan 14, 2027, 9:30 AM");
});

test.each(["Pacific/Honolulu", "UTC", "Pacific/Kiritimati"])(
  "keeps a calendar day on its day in %s",
  (timeZone) => {
    const there = { ...options, timeZone, now: Date.parse("2027-01-14T11:00:00Z") };
    expect(formatDate("2027-01-14", "date", there)).toBe("Jan 14, 2027");
    expect(formatDate("2027-01-14", "date-time", there)).toBe("Jan 14, 2027");
    expect(formatDate("2027-01-14", "time", there)).toBe("Jan 14, 2027");
  },
);

test("moves a moment to the day of the time zone", () => {
  const there = { ...options, timeZone: "Asia/Tokyo" };
  expect(formatDate("2027-01-14T23:30:00Z", "date", there)).toBe("Jan 15, 2027");
  expect(formatDate("2027-01-14T23:30:00Z", "day", there)).toBe("Friday, January 15");
});

test.each([
  ["2027-01-14T11:59:30Z", "now"],
  ["2027-01-14T11:55:00Z", "5 minutes ago"],
  ["2027-01-14T13:00:00Z", "in 1 hour"],
  ["2027-01-13T11:00:00Z", "yesterday"],
  ["2027-01-12T13:00:00Z", "2 days ago"],
  ["2026-11-14T12:00:00Z", "2 months ago"],
  ["2026-01-20T12:00:00Z", "11 months ago"],
  ["2024-01-14T12:00:00Z", "3 years ago"],
  ["2027-01-14", "today"],
  ["2027-01-15", "tomorrow"],
])("says how far %s is", (value, text) => {
  expect(formatDate(value, "relative", options)).toBe(text);
});

test.each([
  ["2027-01-14", "Today"],
  ["2027-01-13", "Yesterday"],
  ["2027-01-04", "Monday, January 4"],
  ["2026-12-31", "Thursday, December 31, 2026"],
])("names the day of %s", (value, text) => {
  expect(formatDate(value, "day", options)).toBe(text);
});

test.each(["", "soon", "2027-02-30", "2027-13-01"])("writes nothing for %j", (value) => {
  expect(formatDate(value, "date", options)).toBe("");
  expect(
    timeView(value, { format: "date", locale: "en-US", timeZone: "UTC", isLocal: true }),
  ).toBeUndefined();
});

describe("a server or a first paint", () => {
  const before = { locale: "en-US", timeZone: undefined, isLocal: false };

  test.each([
    ["relative", "Jan 14, 2027, 11:30 PM"],
    ["day", "Jan 14, 2027"],
    ["time", "11:30 PM"],
  ] as const)("writes %s as an absolute form in UTC", (format, text) => {
    expect(timeView("2027-01-14T23:30:00Z", { ...before, format })!.text).toBe(text);
  });
});

test("writes numbers in each style and language", () => {
  expect(formatNumber(1234567, "number", "en-US")).toBe("1,234,567");
  expect(formatNumber(1234567, "compact", "en-US")).toBe("1.2M");
  expect(formatNumber(0.25, "percent", "en-US")).toBe("25%");
  expect(formatNumber(5, { currency: "USD" }, "en-US")).toBe("$5.00");
  expect(formatNumber(12, { unit: "kilobyte" }, "en-US")).toBe("12 kB");
  expect(formatNumber(1234.5, "number", "de-DE")).toBe("1.234,5");
});

test("joins a list in the language", () => {
  expect(formatList(["Ada", "Grace", "Linus"], "en-US")).toBe("Ada, Grace, and Linus");
});

test("ticks every subscriber on one timer, only while the tab shows", () => {
  vi.useFakeTimers();
  const page = Object.assign(new EventTarget(), { hidden: false });
  vi.stubGlobal("document", page);
  const first = vi.fn();
  const second = vi.fn();
  const stopFirst = subscribeClock(first);
  const stopSecond = subscribeClock(second);
  expect(vi.getTimerCount()).toBe(1);
  vi.advanceTimersByTime(30_000);
  expect([first.mock.calls.length, second.mock.calls.length]).toEqual([1, 1]);
  page.hidden = true;
  page.dispatchEvent(new Event("visibilitychange"));
  vi.advanceTimersByTime(300_000);
  expect(first).toHaveBeenCalledTimes(1);
  page.hidden = false;
  page.dispatchEvent(new Event("visibilitychange"));
  expect(first).toHaveBeenCalledTimes(2);
  stopFirst();
  stopSecond();
  expect(vi.getTimerCount()).toBe(0);
});

test("draws dates far outside our time in every style", () => {
  const far = ["0001-01-01T00:00:00Z", "9999-12-31T23:59:59Z", 1_798_934_400_000_000];
  for (const value of far)
    for (const style of ["date", "date-long", "time", "date-time", "day", "relative"] as const)
      for (const timeZone of ["UTC", "Asia/Kolkata", "America/New_York"])
        expect(formatDate(value, style, { locale: "en-US", timeZone, now })).not.toBe("");
  expect(
    formatDate("0001-01-01T00:00:00Z", "relative", { locale: "en-US", timeZone: "UTC", now }),
  ).toBe("2,027 years ago");
});

test("falls back to the person's zone when the zone is unknown", () => {
  const at = "2027-01-14T00:00:00Z";
  expect(formatDate(at, "date-time", { locale: "en-US", timeZone: "Nowhere/X" })).toBe(
    formatDate(at, "date-time", { locale: "en-US" }),
  );
});
