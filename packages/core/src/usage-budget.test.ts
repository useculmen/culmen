import { expect, test } from "vitest";
import { budgetState } from "./usage-budget.ts";

test("warns from the share it is given and turns to danger at the limit", () => {
  const tones = [79, 80, 99, 100, 101].map((used) => budgetState({ used, limit: 100 }).tone);
  expect(tones).toEqual(["neutral", "warning", "warning", "danger", "danger"]);
  expect(budgetState({ used: 50, limit: 100, warnAt: 0.5 }).tone).toBe("warning");
});

test("says what is left, and goes below zero over the limit", () => {
  expect(budgetState({ used: 30, limit: 100 }).left).toBe(70);
  expect(budgetState({ used: 130, limit: 100 }).left).toBe(-30);
});

test("has nothing left with a limit of 0", () => {
  expect(budgetState({ used: 0, limit: 0 })).toEqual({ tone: "danger", left: 0 });
  expect(budgetState({ used: 2, limit: 0 })).toEqual({ tone: "danger", left: -2 });
});

test("never runs out without a limit", () => {
  expect(budgetState({ used: 7, limit: Infinity })).toEqual({ tone: "neutral", left: Infinity });
});

test("treats amounts that differ only by rounding as equal", () => {
  expect(budgetState({ used: 0.1 + 0.2, limit: 0.3 }).left).toBe(0);
  expect(budgetState({ used: 0.1 + 0.7, limit: 0.8 }).tone).toBe("danger");
  expect(budgetState({ used: 7, limit: 100, warnAt: 0.07 }).tone).toBe("warning");
});
