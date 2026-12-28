import { describe, expect, test } from "vitest";
import { checkData, type DataValues } from "../../contract.ts";
import {
  createTimeScale,
  groupByTime,
  readTime,
  startOfInterval,
  startOfNextInterval,
  timelineData,
  timelineSections,
  type TimelineEvent,
} from "./index.ts";

const at = (value: string) => Date.parse(value);
const iso = (time: number) => new Date(time).toISOString().replace(":00.000Z", "Z");
const newYork = { timeZone: "America/New_York" };

const dayLengths = (from: string, to: string) =>
  createTimeScale({ start: at(from), end: at(to), ...newYork })
    .ticks({ unit: "day" })
    .map(({ start, end }) => (end - start) / 3_600_000);

describe("reading a time", () => {
  test("a date or a time without an offset is on the calendar's own clock", () => {
    expect(readTime("2026-07-04")).toBe(at("2026-07-04T00:00Z"));
    expect(readTime("2026-07-04", newYork)).toBe(at("2026-07-04T04:00Z"));
    expect(readTime("2026-07-04T09:30", newYork)).toBe(at("2026-07-04T13:30Z"));
  });

  test("an offset wins over the time zone, and long fractions are cut", () => {
    expect(readTime("2026-07-04T09:30:00.123456+02:00", newYork)).toBe(
      at("2026-07-04T07:30:00.123Z"),
    );
    expect(readTime("2026-07-04T09:30Z", newYork)).toBe(at("2026-07-04T09:30Z"));
  });

  test("text that is not a real date is not guessed at", () => {
    for (const value of [
      "",
      "soon",
      "2026-02-30",
      "2026-13-01",
      "2026-07-04T25:00",
      "07/04/2026",
      "0050-01-01",
      "2026-01-01T00:00+99:99",
    ])
      expect(readTime(value)).toBeUndefined();
    expect(readTime(new Date(Number.NaN))).toBeUndefined();
  });

  test("a time the clock skips moves ahead, and one it repeats is the first", () => {
    expect(readTime("2026-03-08T02:30", newYork)).toBe(at("2026-03-08T07:30Z"));
    expect(readTime("2026-11-01T01:30", newYork)).toBe(at("2026-11-01T05:30Z"));
  });
});

describe("calendar intervals", () => {
  const time = at("2026-08-19T15:47:31Z");

  test.each([
    [{ unit: "minute", step: 15 }, "2026-08-19T15:45Z", "2026-08-19T16:00Z"],
    [{ unit: "hour", step: 6 }, "2026-08-19T12:00Z", "2026-08-19T18:00Z"],
    [{ unit: "day" }, "2026-08-19T00:00Z", "2026-08-20T00:00Z"],
    [{ unit: "week" }, "2026-08-17T00:00Z", "2026-08-24T00:00Z"],
    [{ unit: "month" }, "2026-08-01T00:00Z", "2026-09-01T00:00Z"],
    [{ unit: "month", step: 3 }, "2026-07-01T00:00Z", "2026-10-01T00:00Z"],
    [{ unit: "year", step: 10 }, "2020-01-01T00:00Z", "2030-01-01T00:00Z"],
  ] as const)("%o holds the time between its start and the next", (interval, start, next) => {
    expect(iso(startOfInterval(time, interval))).toBe(start);
    expect(iso(startOfNextInterval(time, interval))).toBe(next);
  });

  test("a week can start on Sunday, also before 1970", () => {
    const sunday = { weekStartsOn: 0 } as const;
    expect(iso(startOfInterval(time, { unit: "week" }, sunday))).toBe("2026-08-16T00:00Z");
    expect(iso(startOfInterval(at("1969-07-20T20:17Z"), { unit: "week" }))).toBe(
      "1969-07-14T00:00Z",
    );
  });

  test.each([
    ["Pacific/Chatham", { unit: "hour", step: 3 }, "2027-04-03T14:00Z"],
    ["Pacific/Chatham", { unit: "hour", step: 3 }, "2027-09-25T14:00Z"],
    ["Antarctica/Troll", { unit: "hour", step: 2 }, "2027-10-31T01:45Z"],
    ["America/St_Johns", { unit: "day" }, "2010-11-07T03:16Z"],
    ["Pacific/Apia", { unit: "day" }, "2011-12-30T10:30Z"],
  ] as const)(
    "in %s, %o around %s starts before it and ends after",
    (timeZone, interval, value) => {
      const start = startOfInterval(at(value), interval, { timeZone });
      const next = startOfNextInterval(at(value), interval, { timeZone });
      expect(start).toBeLessThanOrEqual(at(value));
      expect(next).toBeGreaterThan(at(value));
      expect(startOfNextInterval(start, interval, { timeZone })).toBe(next);
    },
  );

  test("hours are the same wherever a scale is read, after a half-hour clock change", () => {
    const scale = createTimeScale({
      start: at("2026-04-04T12:00Z"),
      end: at("2026-04-04T18:00Z"),
      timeZone: "Australia/Lord_Howe",
    });
    const within = { start: at("2026-04-04T15:10Z"), end: scale.end };
    const starts = (range = { start: scale.start, end: scale.end }) =>
      scale.ticks({ unit: "hour" }, range).map(({ start }) => iso(start));
    expect(starts().slice(-starts(within).length)).toEqual(starts(within));
    expect(starts(within)[0]).toBe("2026-04-04T15:00Z");
  });

  test("a step that would never end is refused", () => {
    for (const step of [0, -1, 0.5, Number.NaN])
      expect(() => startOfInterval(time, { unit: "month", step })).toThrow(RangeError);
  });
});

describe("a time scale", () => {
  test("places times as parts of its length, so a table cell needs no measuring", () => {
    const scale = createTimeScale({ start: 1000, end: 5000 });
    expect(scale.positionOf(2000)).toBe(0.25);
    expect(scale.timeAt(0.25)).toBe(2000);
    expect(scale.place({ start: 2000, end: 4000 })).toEqual({
      offset: 0.25,
      size: 0.5,
      startsBefore: false,
      endsAfter: false,
    });
  });

  test("cuts a range that goes past an edge and drops one outside", () => {
    const scale = createTimeScale({ start: 1000, end: 5000 });
    expect(scale.place({ start: 0, end: 9000 })).toEqual({
      offset: 0,
      size: 1,
      startsBefore: true,
      endsAfter: true,
    });
    expect(scale.place({ start: 0, end: 1000 })).toBeUndefined();
    expect(scale.place({ start: 5000, end: 6000 })).toBeUndefined();
    expect(scale.place({ start: 4000, end: 2000 })).toBeUndefined();
  });

  test("keeps a milestone on either edge", () => {
    const scale = createTimeScale({ start: 1000, end: 5000 });
    expect(scale.place({ start: 1000, end: 1000 })).toMatchObject({ offset: 0, size: 0 });
    expect(scale.place({ start: 5000, end: 5000 })).toMatchObject({ offset: 1, size: 0 });
  });

  test("a range without length is refused", () => {
    expect(() => createTimeScale({ start: 5, end: 5 })).toThrow(RangeError);
    expect(() => createTimeScale({ start: Number.NaN, end: 5 })).toThrow(RangeError);
  });

  test("ticks cover the scale without gaps, and the first keeps its real start", () => {
    const scale = createTimeScale({
      start: at("2026-01-15T00:00Z"),
      end: at("2026-03-15T00:00Z"),
    });
    const ticks = scale.ticks({ unit: "month" });
    expect(ticks.map(({ start }) => iso(start))).toEqual([
      "2026-01-01T00:00Z",
      "2026-02-01T00:00Z",
      "2026-03-01T00:00Z",
    ]);
    expect(ticks.map(({ startsBefore, endsAfter }) => [startsBefore, endsAfter])).toEqual([
      [true, false],
      [false, false],
      [false, true],
    ]);
    expect(ticks.reduce((total, { size }) => total + size, 0)).toBeCloseTo(1);
  });

  test("ticks can be asked for one part of a long scale", () => {
    const scale = createTimeScale({
      start: at("2000-01-01T00:00Z"),
      end: at("2030-01-01T00:00Z"),
    });
    const within = { start: at("2026-08-19T06:00Z"), end: at("2026-08-21T00:00Z") };
    expect(scale.ticks({ unit: "day" }, within).map(({ start }) => iso(start))).toEqual([
      "2026-08-19T00:00Z",
      "2026-08-20T00:00Z",
    ]);
  });

  test("days are 23 and 25 hours long when the clock changes", () => {
    expect(dayLengths("2026-03-07T05:00Z", "2026-03-10T04:00Z")).toEqual([24, 23, 24]);
    expect(dayLengths("2026-10-31T04:00Z", "2026-11-03T05:00Z")).toEqual([24, 25, 24]);
  });

  test("hour ticks stay in step with the clock on those days", () => {
    const day = createTimeScale({
      start: at("2026-03-08T05:00Z"),
      end: at("2026-03-09T04:00Z"),
      ...newYork,
    });
    expect(day.ticks({ unit: "hour" })).toHaveLength(23);
    expect(day.ticks({ unit: "hour", step: 6 }).map(({ start }) => iso(start))).toEqual([
      "2026-03-08T05:00Z",
      "2026-03-08T10:00Z",
      "2026-03-08T16:00Z",
      "2026-03-08T22:00Z",
    ]);
  });

  test("snaps to the nearer edge of an interval", () => {
    const scale = createTimeScale({
      start: at("2026-08-01T00:00Z"),
      end: at("2026-09-01T00:00Z"),
    });
    expect(iso(scale.snap(at("2026-08-19T11:00Z"), { unit: "day" }))).toBe("2026-08-19T00:00Z");
    expect(iso(scale.snap(at("2026-08-19T13:00Z"), { unit: "day" }))).toBe("2026-08-20T00:00Z");
  });
});

describe("timeline events", () => {
  test("the data in the spec is the type the component takes", () => {
    const events: DataValues<typeof timelineData>["events"] = [
      { id: "1", time: "2026-08-19", title: "Order placed", tone: "success" },
    ];
    const typed: TimelineEvent[] = events;
    expect(checkData(timelineData, { events: typed })).toEqual([]);
    expect(checkData(timelineData, { events: [{ id: "1", title: "Paid" }] })).toMatchObject([
      { name: "events[0].time" },
    ]);
  });

  test("events group by day in the order given, on the calendar's own days", () => {
    const events = [
      { id: "late", time: "2026-08-20T03:00Z" },
      { id: "early", time: "2026-08-19T14:00Z" },
      { id: "before", time: "2026-08-18" },
      { id: "unknown", time: "soon" },
    ];
    const grouped = (calendar = {}) =>
      groupByTime(events, { unit: "day" }, calendar).map(({ start, events: group }) => [
        start === undefined ? undefined : iso(start),
        group.map(({ id }) => id),
      ]);
    expect(grouped()).toEqual([
      ["2026-08-20T00:00Z", ["late"]],
      ["2026-08-19T00:00Z", ["early"]],
      ["2026-08-18T00:00Z", ["before"]],
      [undefined, ["unknown"]],
    ]);
    expect(grouped(newYork)).toEqual([
      ["2026-08-19T04:00Z", ["late", "early"]],
      ["2026-08-18T04:00Z", ["before"]],
      [undefined, ["unknown"]],
    ]);
  });

  test("an event shows only what its heading leaves out", () => {
    const events = [{ time: "2026-08-19T14:05Z" }, { time: "2026-08-19" }, { time: "soon" }];
    const labels = (groupBy: "day" | "month" | "none") =>
      timelineSections(events, { groupBy, locale: "en-GB" }).map(({ label, dateTime, rows }) => [
        label,
        dateTime,
        rows.map((row) => row.label),
      ]);
    expect(labels("day")).toEqual([
      ["Wednesday, 19 August 2026", "2026-08-19", ["14:05", undefined]],
      [undefined, undefined, ["soon"]],
    ]);
    expect(labels("month")).toEqual([
      ["August 2026", "2026-08", ["19 Aug, 14:05", "19 Aug"]],
      [undefined, undefined, ["soon"]],
    ]);
    expect(labels("none")).toEqual([
      [undefined, undefined, ["19 Aug 2026, 14:05", "19 Aug 2026", "soon"]],
    ]);
    expect(timelineSections([], { groupBy: "none" })).toEqual([]);
  });

  test("gives a day that comes back a key of its own", () => {
    const keys = timelineSections(
      ["2026-03-12", "2026-03-11", "2026-03-12"].map((time) => ({ time })),
    ).map(({ key }) => key);
    expect(new Set(keys).size).toBe(3);
  });
});
