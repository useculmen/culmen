import { expect, test } from "vitest";
import { loaderRemaining } from "./loading.ts";

test("holds a loader only when it has appeared and has not shown for its minimum time", () => {
  expect([0, 300, 301, 450, 600, 5000].map(loaderRemaining)).toEqual([0, 0, 299, 150, 0, 0]);
});
