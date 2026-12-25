import { expect, test } from "vitest";
import { repeatFieldMessages } from "../../messages/repeat-field.ts";
import { translateGroup } from "../../translate.ts";
import {
  pickRepeat,
  pickRepeatEnding,
  pressedWeekdays,
  readRepeat,
  repeatChoiceOf,
  repeatChoices,
  repeatPlaces,
  setRepeatEnd,
  setRepeatEvery,
  setRepeatPlace,
  setRepeatWeekdays,
  type RepeatSetting,
} from "./index.ts";

const t = translateGroup(repeatFieldMessages, "en-US");
const tuesday: RepeatSetting = {
  start: "2027-03-09T10:00",
  timeZone: "Europe/Berlin",
  weekStartsOn: 1,
  today: "2027-01-31",
};
const alone: RepeatSetting = { weekStartsOn: 1, today: "2027-01-31" };
const rule = (repeat: string) => readRepeat(repeat)!;
const places = (repeat: string, setting = tuesday) => {
  const { value, items } = repeatPlaces(rule(repeat), setting, t, "en-US")!;
  return {
    shown: items.find((item) => item.value === value)?.label,
    all: items.map(({ label }) => label),
  };
};

test("a rule follows the start, and is written out where there is none", () => {
  expect(
    ["day", "week", "month", "year"].map((unit) => pickRepeat(null, unit as "day", tuesday)),
  ).toEqual(["FREQ=DAILY", "FREQ=WEEKLY", "FREQ=MONTHLY", "FREQ=YEARLY"]);
  expect(
    ["day", "week", "month", "year"].map((unit) => pickRepeat(null, unit as "day", alone)),
  ).toEqual([
    "FREQ=DAILY",
    "FREQ=WEEKLY;BYDAY=SU",
    "FREQ=MONTHLY;BYMONTHDAY=31",
    "FREQ=YEARLY;BYMONTH=1;BYMONTHDAY=31",
  ]);
});

test("another unit keeps the interval and the end, and none empties the field", () => {
  const value = "FREQ=WEEKLY;INTERVAL=2;BYDAY=TU;COUNT=5";
  expect(pickRepeat(value, "month", tuesday)).toBe("FREQ=MONTHLY;INTERVAL=2;COUNT=5");
  expect(pickRepeat(value, "week", tuesday)).toBe(value);
  expect(pickRepeat(value, "", tuesday)).toBeNull();
});

test("a rule it cannot read is Custom and stays as it is", () => {
  const value = "FREQ=MONTHLY;BYDAY=-2MO";
  expect(repeatChoiceOf(value)).toBe("custom");
  expect(pickRepeat(value, "custom", tuesday)).toBe(value);
  expect(pickRepeat(value, "week", tuesday)).toBe("FREQ=WEEKLY");
  expect(repeatChoices(value, true, t).map(({ label }) => label)).toEqual([
    "Daily",
    "Weekly",
    "Monthly",
    "Yearly",
    "Custom",
  ]);
  expect(repeatChoices(null, false, t)[0]).toEqual({ value: "", label: "Does not repeat" });
});

test("weekdays are written in the order of the week, and not at all when only the start is left", () => {
  const weekly = rule("FREQ=WEEKLY");
  expect(pressedWeekdays(weekly, tuesday)).toEqual(["2"]);
  expect(pressedWeekdays(weekly, alone)).toEqual([]);
  expect(setRepeatWeekdays(weekly, ["2", "0", "1"], tuesday)).toBe("FREQ=WEEKLY;BYDAY=MO,TU,SU");
  expect(setRepeatWeekdays(rule("FREQ=WEEKLY;BYDAY=TU,TH"), ["2"], tuesday)).toBe("FREQ=WEEKLY");
  expect(setRepeatWeekdays(rule("FREQ=WEEKLY;BYDAY=TU,TH"), ["4"], tuesday)).toBe(
    "FREQ=WEEKLY;BYDAY=TH",
  );
});

test("the start of the week is taken over only while it has no meaning yet", () => {
  const sunday: RepeatSetting = { ...tuesday, weekStartsOn: 0 };
  expect(setRepeatEvery(rule("FREQ=WEEKLY;BYDAY=TU,SU"), 2, sunday)).toBe(
    "FREQ=WEEKLY;INTERVAL=2;BYDAY=TU,SU;WKST=SU",
  );
  expect(setRepeatEvery(rule("FREQ=WEEKLY;INTERVAL=2;BYDAY=TU,SU"), 3, sunday)).toBe(
    "FREQ=WEEKLY;INTERVAL=3;BYDAY=TU,SU",
  );
});

test("offers what is true of the start", () => {
  expect(places("FREQ=MONTHLY")).toEqual({
    shown: "Day 9",
    all: ["Day 9", "The second Tuesday"],
  });
  expect(places("FREQ=MONTHLY", { ...tuesday, start: "2027-02-28" }).all).toEqual([
    "Day 28",
    "The fourth Sunday",
    "The last Sunday",
    "The last day",
  ]);
  expect(places("FREQ=MONTHLY", { ...tuesday, start: "2027-03-30" }).all).toEqual([
    "Day 30",
    "The last Tuesday",
  ]);
  expect(places("FREQ=YEARLY;BYMONTH=3;BYDAY=2TU")).toEqual({
    shown: "The second Tuesday of March",
    all: ["March 9", "The second Tuesday of March"],
  });
});

test("shows a place that is not true of the start, or that waits for one", () => {
  expect(places("FREQ=MONTHLY;BYMONTHDAY=15").all).toEqual([
    "Day 15",
    "Day 9",
    "The second Tuesday",
  ]);
  expect(places("FREQ=YEARLY;BYMONTH=5;BYDAY=-1MO").shown).toBe("The last Monday of May");
  expect(places("FREQ=MONTHLY", alone).shown).toBe("The day it starts");
  expect(places("FREQ=YEARLY", alone).shown).toBe("The day it starts");
  expect(places("FREQ=YEARLY;BYMONTH=2", { ...tuesday, start: "2027-03-31" }).shown).toBe(
    "February",
  );
  expect(places("FREQ=MONTHLY", { weekStartsOn: 1, today: undefined }).all).toEqual([
    "The day it starts",
  ]);
});

test("a place keeps the interval and the end", () => {
  const monthly = rule("FREQ=MONTHLY;INTERVAL=3;COUNT=4");
  expect(setRepeatPlace(monthly, "FREQ=MONTHLY;BYDAY=2TU", tuesday)).toBe(
    "FREQ=MONTHLY;INTERVAL=3;BYDAY=2TU;COUNT=4",
  );
  expect(setRepeatPlace(monthly, "FREQ=MONTHLY;BYMONTHDAY=9", tuesday)).toBe(
    "FREQ=MONTHLY;INTERVAL=3;COUNT=4",
  );
});

test("an end starts at ten times, and a date and a count stand for the same days", () => {
  const every = rule("FREQ=WEEKLY;INTERVAL=2");
  expect(pickRepeatEnding(every, "count", tuesday)).toBe("FREQ=WEEKLY;INTERVAL=2;COUNT=10");
  const dated = pickRepeatEnding(every, "date", tuesday);
  expect(dated).toBe("FREQ=WEEKLY;INTERVAL=2;UNTIL=20270713T215959Z");
  expect(pickRepeatEnding(rule(dated), "count", tuesday)).toBe("FREQ=WEEKLY;INTERVAL=2;COUNT=10");
  expect(pickRepeatEnding(rule(dated), "never", tuesday)).toBe("FREQ=WEEKLY;INTERVAL=2");
  expect(setRepeatEnd(every, { until: "2027-06-30" }, tuesday)).toBe(
    "FREQ=WEEKLY;INTERVAL=2;UNTIL=20270630T215959Z",
  );
});
