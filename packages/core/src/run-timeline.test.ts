import { expect, test } from "vitest";
import {
  elapsedTicks,
  formatElapsed,
  lengthOfRunRow,
  runTimelineRange,
  timeInRunStatus,
  type RunTimelineRow,
} from "./run-timeline.ts";

const minute = 60_000;

const row: RunTimelineRow = {
  id: "a",
  title: "A",
  status: "working",
  start: 100,
  spans: [
    { status: "working", start: 100, end: 200 },
    { status: "waiting", start: 200, end: 300 },
    { status: "working", start: 300 },
  ],
};

test("puts round times on the axis, five at most and none too close to its end", () => {
  expect(elapsedTicks(241_000).map((tick) => tick / minute)).toEqual([0, 1, 2, 3]);
  expect(elapsedTicks(18 * minute).map((tick) => tick / minute)).toEqual([0, 5, 10, 15]);
  expect(elapsedTicks(5 * minute).map((tick) => tick / minute)).toEqual([0, 1, 2, 3, 4]);
  expect(elapsedTicks(0.9)).toEqual([0]);
  expect(elapsedTicks(400 * 24 * 60 * minute)).toHaveLength(5);
});

test("says a duration in its two largest units", () => {
  expect([0, 400, 9960, 65_000, 3_599_999, 5_400_000].map((ms) => formatElapsed(ms, "en"))).toEqual(
    ["0s", "0.4s", "10s", "1m 5s", "1h", "1h 30m"],
  );
  expect(formatElapsed(65_000, "en", "long")).toBe("1 minute 5 seconds");
});

test("takes the range from the rows, and an open span to its end", () => {
  const range = runTimelineRange([row], { end: 500 });
  expect(range).toEqual({ start: 100, end: 500 });
  const now = () => range.end;
  expect(lengthOfRunRow(row, now)).toBe(400);
  expect(timeInRunStatus(row, now)).toEqual([
    ["working", 300],
    ["waiting", 100],
  ]);
});

const neverAsked = () => {
  throw new Error("asked for the time");
};

test("asks for the time only while a row goes on", () => {
  const finished = { ...row, spans: row.spans.slice(0, 2) };
  expect(lengthOfRunRow(finished, neverAsked)).toBe(200);
  expect(timeInRunStatus(finished, neverAsked)).toHaveLength(2);
});

test("still has a range with nothing in it", () => {
  expect(runTimelineRange([])).toEqual({ start: 0, end: 1000 });
  expect(runTimelineRange([{ ...row, spans: [] }])).toEqual({ start: 100, end: 1100 });
});
