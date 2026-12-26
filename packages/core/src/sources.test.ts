import { expect, test } from "vitest";
import { sourceMatch } from "./sources.ts";

test("writes a score as a percentage of the language", () => {
  expect(sourceMatch(0.825, "en")).toBe("83%");
  expect(sourceMatch(0.82, "de")).toBe("82\u00a0%");
  expect(sourceMatch(undefined, "en")).toBeUndefined();
  expect(sourceMatch(null as unknown as number, "en")).toBeUndefined();
});
