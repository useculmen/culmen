import { expect, test } from "vitest";
import { loadView, type LoadStatus } from "./load-state.ts";

test.each<[LoadStatus, boolean, boolean, string]>([
  ["running", true, false, "placeholder"],
  ["running", true, true, "placeholder"],
  ["running", false, false, "updating"],
  ["running", false, true, "updating"],
  ["failed", true, false, "failed"],
  ["failed", true, true, "failed"],
  ["failed", false, false, "stale"],
  ["failed", false, true, "stale"],
  ["done", true, false, "empty"],
  ["done", true, true, "no-match"],
  ["done", false, false, "content"],
  ["done", false, true, "content"],
])("%s, empty %s, filtered %s shows %s", (status, empty, filtered, view) => {
  expect(loadView({ status, empty, filtered })).toBe(view);
});
