import { expect, test } from "vitest";
import { layoutResources, resourceDays } from "../time/index.ts";
import { arrangeResources } from "./arrange-resources.ts";

const days = resourceDays("week", "2027-03-22");
const resources = new Set(["ana", "ben"]);

const span = (id: string, track: string, start: number, end: number) => ({ id, track, start, end });

test("a month shows its own days, and a booking fills each day it touches", () => {
  expect(resourceDays("month", "2027-02-10")).toHaveLength(28);
  const event = { id: "late", title: "Late", start: "2027-03-22T22:00", end: "2027-03-23T06:00" };
  const [part] = layoutResources([{ ...event, resource: "gone" }], days, { resources });
  expect(part).toMatchObject({ track: "", start: 0, end: 2 });
  const [night] = layoutResources([event], ["2027-03-23"], { resources });
  expect(night).toMatchObject({ start: 0, end: 360, startsBefore: true });
  const [whole] = layoutResources(
    [{ ...event, start: "2027-03-23", end: "2027-03-23" }],
    ["2027-03-23"],
    { resources },
  );
  expect(whole).toMatchObject({ start: 0, end: 1440 });
  const hire = { ...event, start: "2027-03-22T10:00", end: "2027-03-23T12:00" };
  expect(layoutResources([hire], ["2027-03-22"], { resources })[0]).toMatchObject({ start: 600 });
  expect(layoutResources([hire], ["2027-03-23"], { resources })[0]).toMatchObject({ end: 720 });
});

test("a row is as high as its bookings that overlap, and never lower than asked", () => {
  const parts = [span("a", "ana", 0, 2), span("b", "ana", 1, 3), span("c", "ben", 4, 5)];
  const { rows, places, lanes, beside } = arrangeResources(parts, ["", "ana", "ben"], {
    length: 7,
    shortest: 1,
    least: new Map([["ben", 2]]),
  });
  expect(rows).toEqual([
    { id: "", lanes: 1, above: 0 },
    { id: "ana", lanes: 2, above: 1 },
    { id: "ben", lanes: 2, above: 3 },
  ]);
  expect(lanes).toBe(5);
  expect(places.get("b")).toMatchObject({ row: 1, lane: 1, start: 1 / 7 });
  expect(beside("c", "ArrowUp")).toBe("b");
  expect(beside("a", "ArrowUp")).toBe("a");
});
