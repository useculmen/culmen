import { expect, test } from "vitest";
import { shownWeeks } from "../time/index.ts";
import { arrangeSchedule, moreId } from "./arrange.ts";

const weeks = shownWeeks("month", "2027-03-10");
const day = (id: string, track: string, at: number, days = 1) => ({
  id,
  track,
  start: at,
  end: at + days,
});

test("events past the limit are counted on each of their days", () => {
  const bars = [
    day("long", "2027-03-08", 0, 3),
    day("one", "2027-03-08", 0),
    day("two", "2027-03-08", 0),
    day("three", "2027-03-08", 0, 2),
  ];
  const {
    bars: places,
    more,
    lanes,
  } = arrangeSchedule({ bars, timed: [] }, { weeks, minutes: 1440, mostLanes: 2 });
  expect([...places.keys()].toSorted()).toEqual(["long", "three"]);
  expect([...more]).toEqual([["2027-03-08", 2]]);
  expect(lanes).toBe(2);
});

test("the event in hand is shown although its lane is past the limit", () => {
  const bars = ["a", "b", "c"].map((id) => day(id, "2027-03-08", 0));
  const { bars: places } = arrangeSchedule(
    { bars, timed: [] },
    { weeks, minutes: 1440, mostLanes: 2, always: "c" },
  );
  expect(places.get("c")!.lane).toBe(1);
});

test("the arrow keys go through a day, then to the nearest day that has events", () => {
  const { beside } = arrangeSchedule(
    {
      bars: [
        day("fair", "2027-03-08", 0),
        day("post", "2027-03-08", 0),
        day("hidden", "2027-03-08", 0),
        day("demo", "2027-03-08", 4),
        day("next", "2027-03-15", 0),
      ],
      timed: [],
    },
    { weeks, minutes: 1440, mostLanes: 2 },
  );
  expect(beside("fair", "ArrowDown")).toBe("post");
  expect(beside("post", "ArrowDown")).toBe(moreId("2027-03-08"));
  expect(beside(moreId("2027-03-08"), "ArrowDown")).toBe("next");
  expect(beside("next", "ArrowUp")).toBe(moreId("2027-03-08"));
  expect(beside("post", "ArrowRight")).toBe("demo");
  expect(beside("demo", "ArrowLeft")).toBe("fair");
  expect(beside("demo", "ArrowRight")).toBe("next");
  expect(beside("next", "ArrowRight")).toBe("next");
  expect(beside("fair", "End")).toBe(moreId("2027-03-08"));
  expect(beside("fair", "a")).toBeUndefined();
});
