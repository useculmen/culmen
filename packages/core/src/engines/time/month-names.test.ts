import { expect, test } from "vitest";
import { nameMonth } from "./month-names.ts";

test("names the months of the calendar that a repeat counts in", () => {
  expect(nameMonth(1, "en-US")).toBe("January");
  expect(nameMonth(1, "fa-IR")).toBe("ژانویه");
});
