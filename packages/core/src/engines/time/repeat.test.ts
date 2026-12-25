import { describe, expect, test } from "vitest";
import { repeatMessages } from "../../messages/repeat.ts";
import { translateGroup } from "../../translate.ts";
import {
  dateOfDay,
  dayOf,
  describeRepeat,
  nextStarts,
  readRepeat,
  repeatDays,
  repeatUntil,
  writeRepeat,
  type RepeatStart,
} from "./index.ts";

const newYork = { timeZone: "America/New_York" };
const berlin = { timeZone: "Europe/Berlin" };

const daysOf = (repeat: string, start: string, count: number) =>
  nextStarts({ start: `${start}T09:00`, repeat }, "1997-01-01", count, newYork).map((next) => {
    expect(next.slice(10)).toBe("T09:00");
    return next.slice(0, 10);
  });

const dates = (...months: [month: string, ...days: number[]][]) =>
  months.flatMap(([month, ...days]) =>
    days.map((day) => `${month}-${String(day).padStart(2, "0")}`),
  );

const evenly = (start: string, step: number, count: number) =>
  Array.from({ length: count }, (_, index) => dateOfDay(dayOf(start)! + index * step));

const everyOtherWeekUntil = dates(
  ["1997-09", 1, 3, 5, 15, 17, 19, 29],
  ["1997-10", 1, 3, 13, 15, 17, 27, 29, 31],
  ["1997-11", 10, 12, 14, 24, 26, 28],
  ["1997-12", 8, 10, 12, 22],
);

const fiveWeeks = dates(["1997-09", 2, 4, 9, 11, 16, 18, 23, 25, 30], ["1997-10", 2]);

const firstFridays = ["1997-09-05", "1997-10-03", "1997-11-07", "1997-12-05"];

const standard: [repeat: string, start: string, days: string[], ends: boolean][] = [
  ["FREQ=DAILY;COUNT=10", "1997-09-02", evenly("1997-09-02", 1, 10), true],
  ["FREQ=DAILY;UNTIL=19971224T000000Z", "1997-09-02", evenly("1997-09-02", 1, 113), true],
  ["FREQ=DAILY;INTERVAL=2", "1997-09-02", evenly("1997-09-02", 2, 47), false],
  ["FREQ=DAILY;INTERVAL=10;COUNT=5", "1997-09-02", evenly("1997-09-02", 10, 5), true],
  ["FREQ=WEEKLY;COUNT=10", "1997-09-02", evenly("1997-09-02", 7, 10), true],
  ["FREQ=WEEKLY;UNTIL=19971224T000000Z", "1997-09-02", evenly("1997-09-02", 7, 17), true],
  ["FREQ=WEEKLY;INTERVAL=2;WKST=SU", "1997-09-02", evenly("1997-09-02", 14, 13), false],
  ["FREQ=WEEKLY;UNTIL=19971007T000000Z;WKST=SU;BYDAY=TU,TH", "1997-09-02", fiveWeeks, true],
  ["FREQ=WEEKLY;COUNT=10;WKST=SU;BYDAY=TU,TH", "1997-09-02", fiveWeeks, true],
  [
    "FREQ=WEEKLY;INTERVAL=2;UNTIL=19971224T000000Z;WKST=SU;BYDAY=MO,WE,FR",
    "1997-09-01",
    everyOtherWeekUntil,
    true,
  ],
  [
    "FREQ=WEEKLY;INTERVAL=2;COUNT=8;WKST=SU;BYDAY=TU,TH",
    "1997-09-02",
    dates(["1997-09", 2, 4, 16, 18, 30], ["1997-10", 2, 14, 16]),
    true,
  ],
  [
    "FREQ=MONTHLY;COUNT=10;BYDAY=1FR",
    "1997-09-05",
    [
      ...firstFridays,
      "1998-01-02",
      "1998-02-06",
      "1998-03-06",
      "1998-04-03",
      "1998-05-01",
      "1998-06-05",
    ],
    true,
  ],
  ["FREQ=MONTHLY;UNTIL=19971224T000000Z;BYDAY=1FR", "1997-09-05", firstFridays, true],
  [
    "FREQ=WEEKLY;INTERVAL=2;COUNT=4;BYDAY=TU,SU;WKST=MO",
    "1997-08-05",
    dates(["1997-08", 5, 10, 19, 24]),
    true,
  ],
  [
    "FREQ=WEEKLY;INTERVAL=2;COUNT=4;BYDAY=TU,SU;WKST=SU",
    "1997-08-05",
    dates(["1997-08", 5, 17, 19, 31]),
    true,
  ],
];

const outside = [
  "FREQ=YEARLY;UNTIL=20000131T140000Z;BYMONTH=1;BYDAY=SU,MO,TU,WE,TH,FR,SA",
  "FREQ=DAILY;UNTIL=20000131T140000Z;BYMONTH=1",
  "FREQ=MONTHLY;INTERVAL=2;COUNT=10;BYDAY=1SU,-1SU",
  "FREQ=MONTHLY;COUNT=6;BYDAY=-2MO",
  "FREQ=MONTHLY;BYMONTHDAY=-3",
  "FREQ=MONTHLY;COUNT=10;BYMONTHDAY=2,15",
  "FREQ=MONTHLY;COUNT=10;BYMONTHDAY=1,-1",
  "FREQ=MONTHLY;INTERVAL=2;BYDAY=TU",
  "FREQ=YEARLY;COUNT=10;BYMONTH=6,7",
  "FREQ=YEARLY;INTERVAL=3;COUNT=10;BYYEARDAY=1,100,200",
  "FREQ=YEARLY;BYDAY=20MO",
  "FREQ=YEARLY;BYWEEKNO=20;BYDAY=MO",
  "FREQ=YEARLY;BYMONTH=3;BYDAY=TH",
  "FREQ=MONTHLY;BYDAY=FR;BYMONTHDAY=13",
  "FREQ=YEARLY;INTERVAL=4;BYMONTH=11;BYDAY=TU;BYMONTHDAY=2,3,4,5,6,7,8",
  "FREQ=MONTHLY;COUNT=3;BYDAY=TU,WE,TH;BYSETPOS=3",
  "FREQ=HOURLY;INTERVAL=3;UNTIL=19970902T170000Z",
  "FREQ=MINUTELY;INTERVAL=15;COUNT=6",
  "FREQ=DAILY;BYHOUR=9,10,11,12,13,14,15,16;BYMINUTE=0,20,40",
  "FREQ=YEARLY;BYMONTHDAY=12",
  "FREQ=YEARLY;BYDAY=2TU",
  "FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=30",
  "FREQ=YEARLY;BYMONTH=13",
  "FREQ=MONTHLY;BYDAY=5FR",
  "FREQ=MONTHLY;BYDAY=0FR",
  "FREQ=MONTHLY;BYMONTHDAY=0",
  "FREQ=MONTHLY;BYMONTHDAY=32",
  "FREQ=MONTHLY;BYMONTH=3",
  "FREQ=WEEKLY;BYDAY=1TU",
  "FREQ=WEEKLY;BYDAY=",
  "FREQ=WEEKLY;BYMONTH=3",
  "FREQ=DAILY;BYDAY=MO",
  "FREQ=DAILY;COUNT=3;UNTIL=20270101",
  "FREQ=DAILY;COUNT=0",
  "FREQ=DAILY;COUNT=1.5",
  "FREQ=DAILY;INTERVAL=0",
  "FREQ=DAILY;UNTIL=20270230",
  "FREQ=DAILY;UNTIL=20270201T090000",
  "FREQ=DAILY;WKST=XX",
  "FREQ=DAILY;FREQ=WEEKLY",
  "FREQ=DAILY;X-MOOD=1",
  "FREQ=DAILY;",
  "RRULE:FREQ=DAILY",
  "INTERVAL=2",
  "",
];

const t = translateGroup(repeatMessages, "en-US");

const words = (repeat: string, from: RepeatStart = {}) =>
  describeRepeat(readRepeat(repeat)!, t, { locale: "en-US", ...from });

describe("the examples of RFC 5545", () => {
  test.each(standard)("%s from %s", (repeat, start, days, ends) => {
    expect(daysOf(repeat, start, ends ? days.length + 5 : days.length)).toEqual(days);
  });
});

describe("reading and writing", () => {
  test.each(outside)("%s is outside the subset", (repeat) => {
    expect(readRepeat(repeat)).toBeUndefined();
  });

  test.each(standard)("%s stays the same rule", (repeat) => {
    const rule = readRepeat(repeat)!;
    const written = writeRepeat(rule);
    expect(writeRepeat(readRepeat(written)!)).toBe(written);
    const start = dayOf("1997-09-02")!;
    const range = { from: start, to: start + 800 };
    expect(repeatDays(readRepeat(written)!, start, range)).toEqual(repeatDays(rule, start, range));
  });

  test("reads the parts in any order and case", () => {
    expect(readRepeat("until=20270630;byday=tu;interval=2;freq=weekly")).toEqual({
      unit: "week",
      every: 2,
      weekdays: [2],
      until: "2027-06-30",
    });
    expect(readRepeat("FREQ=MONTHLY;BYDAY=+2TU")).toEqual({
      unit: "month",
      every: 1,
      nth: 2,
      weekday: 2,
    });
    expect(readRepeat("FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1")).toEqual({
      unit: "year",
      every: 1,
      month: 2,
      monthDay: -1,
    });
  });

  test("writes each part, and a week start only where it matters", () => {
    expect(writeRepeat({ unit: "week", every: 2, weekdays: [2], until: "2027-06-30" })).toBe(
      "FREQ=WEEKLY;INTERVAL=2;BYDAY=TU;UNTIL=20270630",
    );
    expect(writeRepeat({ unit: "week", every: 2, weekdays: [1, 5], weekStartsOn: 0 })).toBe(
      "FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,FR;WKST=SU",
    );
    expect(writeRepeat({ unit: "week", every: 1, weekdays: [1, 5], weekStartsOn: 0 })).toBe(
      "FREQ=WEEKLY;BYDAY=MO,FR",
    );
    expect(writeRepeat({ unit: "year", every: 1, month: 5, nth: -1, weekday: 1, count: 3 })).toBe(
      "FREQ=YEARLY;BYMONTH=5;BYDAY=-1MO;COUNT=3",
    );
    expect(writeRepeat({ unit: "month", every: 1, monthDay: -1 })).toBe(
      "FREQ=MONTHLY;BYMONTHDAY=-1",
    );
  });

  test("an end date has the form of the start", () => {
    const rule = { unit: "day", every: 1, until: "2027-06-30" } as const;
    expect(writeRepeat(rule, { start: "2027-06-01" })).toBe("FREQ=DAILY;UNTIL=20270630");
    expect(writeRepeat(rule, { start: "2027-06-01T09:00Z" })).toBe(
      "FREQ=DAILY;UNTIL=20270630T235959Z",
    );
    expect(writeRepeat(rule, { start: "2027-06-01T09:00", ...berlin })).toBe(
      "FREQ=DAILY;UNTIL=20270630T215959Z",
    );
    const instant = { ...rule, until: "2027-06-30T21:59:59Z" };
    expect(writeRepeat(instant, { start: "2027-06-01T09:00", ...berlin })).toBe(
      "FREQ=DAILY;UNTIL=20270630T215959Z",
    );
    expect(writeRepeat(instant, { start: "2027-06-01" })).toBe("FREQ=DAILY;UNTIL=20270630");
  });
});

const days = (repeat: string, start: string, from: string, to: string) =>
  repeatDays(readRepeat(repeat)!, dayOf(start)!, { from: dayOf(from)!, to: dayOf(to)! }).map(
    dateOfDay,
  );

describe("days", () => {
  test("the week start decides which week is every other week", () => {
    const rule = "FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,SU";
    expect(days(rule, "2027-03-01", "2027-03-01", "2027-03-31")).toEqual(
      dates(["2027-03", 1, 7, 15, 21, 29]),
    );
    expect(days(`${rule};WKST=SU`, "2027-03-01", "2027-03-01", "2027-03-31")).toEqual(
      dates(["2027-03", 1, 14, 15, 28, 29]),
    );
  });

  test("a month without the day is skipped", () => {
    expect(days("FREQ=MONTHLY", "2027-01-31", "2027-01-01", "2027-07-31")).toEqual([
      "2027-01-31",
      "2027-03-31",
      "2027-05-31",
      "2027-07-31",
    ]);
    expect(days("FREQ=MONTHLY;BYMONTHDAY=-1", "2028-01-31", "2028-02-01", "2028-04-30")).toEqual([
      "2028-02-29",
      "2028-03-31",
      "2028-04-30",
    ]);
  });

  test("February 29 comes in leap years, also across 2100", () => {
    expect(days("FREQ=YEARLY", "2088-02-29", "2088-01-01", "2110-01-01")).toEqual([
      "2088-02-29",
      "2092-02-29",
      "2096-02-29",
      "2104-02-29",
      "2108-02-29",
    ]);
  });

  test("the last Friday, and the start as the first of the count when it is another day", () => {
    expect(days("FREQ=MONTHLY;BYDAY=-1FR", "2027-01-29", "2027-01-01", "2027-04-30")).toEqual([
      "2027-01-29",
      "2027-02-26",
      "2027-03-26",
      "2027-04-30",
    ]);
    expect(days("FREQ=WEEKLY;BYDAY=TU;COUNT=3", "2027-03-01", "2027-01-01", "2028-01-01")).toEqual(
      dates(["2027-03", 1, 2, 9]),
    );
  });

  test("a range in the middle holds the same days as the whole", () => {
    for (const repeat of [
      "FREQ=DAILY;INTERVAL=3",
      "FREQ=WEEKLY;INTERVAL=3;BYDAY=MO,TH,SU",
      "FREQ=MONTHLY;INTERVAL=5;BYMONTHDAY=30",
      "FREQ=YEARLY;INTERVAL=3;BYMONTH=11;BYDAY=4TH",
      "FREQ=MONTHLY;BYDAY=2TU;COUNT=30",
    ]) {
      const whole = days(repeat, "2020-02-12", "2020-01-01", "2036-01-01");
      const middle = days(repeat, "2020-02-12", "2022-05-05", "2032-02-02");
      expect(middle.length).toBeGreaterThan(2);
      expect(middle).toEqual(whole.filter((day) => day >= "2022-05-05" && day <= "2032-02-02"));
    }
  });

  test("an old rule and a rule that never comes back end", () => {
    expect(days("FREQ=DAILY", "2000-01-01", "2027-03-01", "2027-04-11")).toHaveLength(42);
    expect(
      days("FREQ=DAILY;INTERVAL=99999999999999", "2000-01-01", "2000-01-01", "9999-12-31"),
    ).toHaveLength(1);
    expect(days("FREQ=YEARLY;BYMONTH=2", "2027-03-31", "2027-01-01", "9999-12-31")).toHaveLength(1);
  });
});

const lastStart = (repeat: string, start = "2027-06-28T21:00") =>
  nextStarts({ start, repeat: `FREQ=DAILY;UNTIL=${repeat}` }, "2027-01-01", 9, newYork).at(-1);

describe("the next starts", () => {
  test("nine in Berlin stays nine across both changes of the clock", () => {
    const event = { start: "2027-03-22T09:00", repeat: "FREQ=WEEKLY" };
    expect(nextStarts(event, "2027-03-22T09:00", 2, berlin)).toEqual([
      "2027-03-29T09:00",
      "2027-04-05T09:00",
    ]);
    const marked = { ...berlin, start: "2027-10-25T07:00Z", repeat: "FREQ=WEEKLY" };
    expect(nextStarts(marked, "2027-10-01", 2)).toEqual(["2027-10-25T07:00Z", "2027-11-01T08:00Z"]);
  });

  test("a daily event at half past two happens once on each day the clock changes", () => {
    const repeat = "FREQ=DAILY";
    expect(nextStarts({ start: "2027-03-27T02:30", repeat }, "2027-03-27", 3, berlin)).toEqual([
      "2027-03-27T02:30",
      "2027-03-28T03:30",
      "2027-03-29T02:30",
    ]);
    const autumn = { ...berlin, start: "2027-10-30T00:30Z", repeat };
    expect(nextStarts(autumn, "2027-10-30", 3)).toEqual([
      "2027-10-30T00:30Z",
      "2027-10-31T00:30Z",
      "2027-11-01T01:30Z",
    ]);
  });

  test("an event that starts in the hour the clock skips keeps the time it was given", () => {
    const event = { start: "2027-03-28T02:30", repeat: "FREQ=DAILY" };
    expect(nextStarts(event, "2027-03-28", 2, berlin)).toEqual([
      "2027-03-28T02:30",
      "2027-03-29T02:30",
    ]);
  });

  test("ten in New York is seen in Berlin on the clock of New York", () => {
    const event = { ...newYork, start: "2027-03-09T16:00", repeat: "FREQ=WEEKLY" };
    expect(nextStarts(event, "2027-03-09", 4, berlin)).toEqual([
      "2027-03-09T16:00",
      "2027-03-16T15:00",
      "2027-03-23T15:00",
      "2027-03-30T16:00",
    ]);
  });

  test("a start with Z and no zone keeps its UTC time", () => {
    const event = { start: "2027-03-27T09:00Z", repeat: "FREQ=DAILY" };
    expect(nextStarts(event, "2027-03-27", 2, berlin)).toEqual([
      "2027-03-27T09:00Z",
      "2027-03-28T09:00Z",
    ]);
  });

  test("an exception still counts, and is left out in any way of writing its time", () => {
    const event = {
      start: "2027-03-22T09:00",
      repeat: "FREQ=DAILY;COUNT=4",
      except: ["2027-03-23T08:00Z", "2027-03-22T09:00"],
    };
    expect(nextStarts(event, "2027-01-01", 9, berlin)).toEqual([
      "2027-03-24T09:00",
      "2027-03-25T09:00",
    ]);
  });

  test("an end that is a date includes that day, and an end with a time is exact", () => {
    expect(lastStart("20270630")).toBe("2027-06-30T21:00");
    expect(lastStart("20270701T010000Z")).toBe("2027-06-30T21:00");
    expect(lastStart("20270701T005959Z")).toBe("2027-06-29T21:00");
    expect(lastStart("20270630", "2027-06-28")).toBe("2027-06-30");
    expect(lastStart("20270101")).toBe("2027-06-28T21:00");
  });

  test("whole days stay dates, and one event or a rule that cannot be read starts once", () => {
    expect(
      nextStarts({ start: "2028-02-29", repeat: "FREQ=YEARLY" }, "2028-02-29", 1, berlin),
    ).toEqual(["2032-02-29"]);
    expect(nextStarts({ start: "2027-03-22" }, "2027-03-21", 3)).toEqual(["2027-03-22"]);
    expect(nextStarts({ start: "2027-03-22" }, "2027-03-22", 3)).toEqual([]);
    expect(
      nextStarts({ start: "2027-03-22", repeat: "FREQ=DAILY;BYDAY=MO" }, "2027-03-01", 3),
    ).toEqual(["2027-03-22"]);
    expect(nextStarts({ start: "soon", repeat: "FREQ=DAILY" }, "2027-03-01", 3)).toEqual([]);
    expect(nextStarts({ start: "2027-03-22", repeat: "FREQ=DAILY" }, "later", 3)).toEqual([]);
  });
});

describe("words", () => {
  test.each([
    [
      "FREQ=WEEKLY;INTERVAL=2;BYDAY=TU;UNTIL=20270630",
      "Every 2 weeks on Tuesday, until June 30, 2027",
    ],
    ["FREQ=DAILY", "Every day"],
    ["FREQ=DAILY;INTERVAL=3;COUNT=1", "Every 3 days, 1 time"],
    ["FREQ=WEEKLY", "Every week"],
    ["FREQ=WEEKLY;BYDAY=FR,MO;COUNT=10", "Every week on Monday and Friday, 10 times"],
    ["FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,SU;WKST=SU", "Every 2 weeks on Sunday and Monday"],
    ["FREQ=MONTHLY", "Every month"],
    ["FREQ=MONTHLY;BYMONTHDAY=31", "Every month on day 31"],
    ["FREQ=MONTHLY;BYMONTHDAY=-1", "Every month on the last day"],
    ["FREQ=MONTHLY;INTERVAL=3;BYDAY=2TU", "Every 3 months on the second Tuesday"],
    ["FREQ=YEARLY", "Every year"],
    ["FREQ=YEARLY;BYMONTH=3", "Every year in March"],
    ["FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=29", "Every year on February 29"],
    ["FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1", "Every year on the last day of February"],
    ["FREQ=YEARLY;BYMONTH=5;BYDAY=-1MO", "Every year on the last Monday of May"],
  ])("%s reads %s", (repeat, text) => {
    expect(words(repeat)).toBe(text);
  });

  test("the start fills in what the rule leaves to it", () => {
    const start = "2027-03-09T10:00";
    expect(words("FREQ=WEEKLY", { start })).toBe("Every week on Tuesday");
    expect(words("FREQ=MONTHLY", { start })).toBe("Every month on day 9");
    expect(words("FREQ=YEARLY", { start })).toBe("Every year on March 9");
    expect(words("FREQ=YEARLY;BYMONTH=2", { start: "2027-03-31" })).toBe("Every year in February");
    expect(words("FREQ=WEEKLY", { start: "2027-03-09T01:00Z", ...newYork })).toBe(
      "Every week on Monday",
    );
  });

  test("an end with a time reads as the last day that can have a start", () => {
    const until = "FREQ=DAILY;UNTIL=19971224T000000Z";
    expect(words(until, { start: "1997-09-02T09:00", ...newYork })).toBe(
      "Every day, until December 23, 1997",
    );
    expect(repeatUntil(readRepeat(until)!, { start: "1997-09-02T09:00Z" })).toBe("1997-12-23");
    expect(repeatUntil(readRepeat(until)!, newYork)).toBe("1997-12-23");
    expect(repeatUntil(readRepeat(until)!, { start: "1997-09-02" })).toBe("1997-12-24");
    expect(repeatUntil(readRepeat("FREQ=DAILY")!)).toBeUndefined();
  });

  test("another language uses its own names", () => {
    expect(
      describeRepeat(readRepeat("FREQ=WEEKLY;BYDAY=TU;UNTIL=20270630")!, t, { locale: "de-DE" }),
    ).toBe("Every week on Dienstag, until 30. Juni 2027");
  });
});
