import { describe, expect, test } from "vitest";
import { comparePlans, countPlanChanges, planChoices, type PlanReviewStep } from "./plan-review.ts";

const plan = (...steps: string[]): PlanReviewStep[] =>
  steps.map((step) => {
    const [id = "", label = `Step ${id}`] = step.split(":");
    return { id, label };
  });

const told = (before: PlanReviewStep[] | undefined, after: PlanReviewStep[]) =>
  comparePlans(before, after).map(({ id, changes }) => [id, ...changes].join(" "));

describe("comparePlans", () => {
  test("marks nothing in a first version or an equal one", () => {
    expect(told(undefined, plan("a", "b"))).toEqual(["a", "b"]);
    expect(told(plan("a", "b"), plan("a", "b"))).toEqual(["a", "b"]);
  });

  test("marks added, removed and reworded steps, with the text and place they had", () => {
    const steps = comparePlans(plan("a", "b:Test", "c"), plan("a", "b:Test twice", "d"));
    expect(steps).toEqual([
      { id: "a", label: "Step a", place: 1, changes: [] },
      {
        id: "b",
        label: "Test twice",
        place: 2,
        changes: ["reworded"],
        before: { label: "Test", place: 2 },
      },
      {
        id: "c",
        label: "Step c",
        changes: ["removed"],
        before: { label: "Step c", place: 3 },
      },
      { id: "d", label: "Step d", place: 3, changes: ["added"] },
    ]);
  });

  test("marks only the steps that changed their order, not the ones they passed", () => {
    expect(told(plan("a", "b", "c", "d"), plan("b", "c", "d", "a"))).toEqual([
      "b",
      "c",
      "d",
      "a moved",
    ]);
    expect(told(plan("a", "b", "c"), plan("x", "a", "b", "c"))).toEqual(["x added", "a", "b", "c"]);
    expect(told(plan("a", "b", "c"), plan("b", "c"))).toEqual(["a removed", "b", "c"]);
  });

  test("says both when a step is moved and reworded", () => {
    expect(told(plan("a", "b", "c"), plan("b", "c", "a:Later"))).toEqual([
      "b",
      "c",
      "a reworded moved",
    ]);
  });

  test("keeps removed steps together where they stood", () => {
    expect(told(plan("a", "b", "c", "d"), plan("a", "d"))).toEqual([
      "a",
      "b removed",
      "c removed",
      "d",
    ]);
    expect(told(plan("a", "b"), [])).toEqual(["a removed", "b removed"]);
  });
});

test("counts each kind of change that happened", () => {
  expect(countPlanChanges(comparePlans(plan("a", "b", "c"), plan("c:New", "a", "x")))).toEqual([
    ["added", 1],
    ["removed", 1],
    ["reworded", 1],
    ["moved", 1],
  ]);
});

test("offers the options of the request, and always a way to reject", () => {
  expect(planChoices().map(({ decision }) => decision)).toEqual(["approve", "revise", "deny"]);
  const once = { id: "once", label: "Run it", decision: "approve" } as const;
  const never = { id: "never", label: "Stop", decision: "deny", lasting: true } as const;
  expect(planChoices([once])).toEqual([once, { decision: "deny" }]);
  expect(planChoices([once, never])).toEqual([once, never]);
});
