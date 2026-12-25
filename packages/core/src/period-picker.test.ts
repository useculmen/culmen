import { expect, test } from "vitest";
import { periodPickerMessages } from "./messages/period-picker.ts";
import {
  canTurnPeriods,
  movePeriod,
  periodRows,
  periodText,
  readTypedPeriod,
  type PeriodRules,
} from "./period-picker.ts";
import { translateGroup } from "./translate.ts";

const words = { t: translateGroup(periodPickerMessages, "en-US"), locale: "en-US" };

const move = (key: string, from: string, rules: PeriodRules, isRightToLeft = false) =>
  movePeriod(
    { key, altKey: false, ctrlKey: false, metaKey: false },
    from,
    periodRows(Number(from.slice(0, 4)), rules.unit, words).flat(),
    rules,
    isRightToLeft,
  );

const free = { min: undefined, max: undefined };

test("reads back the quarter names of a translation, and Q as well", () => {
  const t = translateGroup(periodPickerMessages, "fr-FR", { "periodPicker.quarter": "T{quarter}" });
  const french = { t, locale: "fr-FR" };
  expect(periodText("2026-Q4", french)).toBe("T4 2026");
  expect(readTypedPeriod("T4 2026", "quarter", french)).toBe("2026-Q4");
  expect(readTypedPeriod("Q4 2026", "quarter", french)).toBe("2026-Q4");
});

test("the arrow keys follow the direction of the text", () => {
  expect(move("ArrowLeft", "2026-01", { unit: "month", ...free })).toBe("2025-12");
  expect(move("ArrowLeft", "2026-12", { unit: "month", ...free }, true)).toBe("2027-01");
});

test("each key stops at the limits and other keys do nothing", () => {
  const rules: PeriodRules = { unit: "month", min: "2026-02", max: "2026-11" };
  expect(move("PageUp", "2026-05", rules)).toBe("2026-02");
  expect(move("PageDown", "2026-05", rules)).toBe("2026-11");
  expect(move("Home", "2026-02", rules)).toBe("2026-02");
  expect(move("a", "2026-05", rules)).toBe(undefined);
});

test("offers no page before the first year or after the last", () => {
  const rules: PeriodRules = { unit: "year", ...free };
  expect(periodRows(0, "year", words).flat()[0]!.value).toBe("0001");
  expect(canTurnPeriods(0, -1, rules)).toBe(false);
  expect(canTurnPeriods(9996, 1, rules)).toBe(false);
  expect(canTurnPeriods(2016, 1, rules)).toBe(true);
});
