import { expect, test } from "vitest";
import { lastDays } from "./last-days.ts";

test("counts back whole days, today included, over months and years", () => {
  expect(lastDays(7, "2026-10-09")).toEqual(["2026-10-03", "2026-10-09"]);
  expect(lastDays(1, "2026-10-09")).toEqual(["2026-10-09", "2026-10-09"]);
  expect(lastDays(30, "2028-03-01")).toEqual(["2028-02-01", "2028-03-01"]);
  expect(lastDays(2, "2027-01-01")).toEqual(["2026-12-31", "2027-01-01"]);
});
