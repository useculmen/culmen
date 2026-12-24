import { describe, expect, test } from "vitest";
import { translate } from "./messages.ts";
import {
  comparePlans,
  countPlanChanges,
  describePlanChanges,
  describePlanStatus,
  describePlanStep,
  planAnswer,
  planBefore,
  planChoices,
  showPlan,
  type PlanReviewStep,
} from "./plan-review.ts";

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

describe("showPlan", () => {
  const versions = [1, 2, 3].map((version) => ({
    version,
    steps: plan(...["a", "b", "c"].slice(0, version)),
  }));

  test("counts from the version that was on screen, and only forward", () => {
    const first = showPlan(undefined, versions, 1);
    const third = showPlan(first, versions, 3);
    expect(third).toEqual({ ...versions[2], before: versions[0] });
    expect(showPlan(third, versions, 3)).toEqual(third);
    expect(showPlan(third, versions, 2)).toEqual(versions[1]);
  });

  test("keeps the steps of a version the app has dropped", () => {
    const first = showPlan(undefined, versions, 1);
    expect(showPlan(first, versions.slice(1), 1)).toEqual(first);
    expect(showPlan(undefined, [], 0)).toEqual({ version: 0, steps: [] });
  });

  test("counts from the version the person has seen when none was on screen", () => {
    const third = showPlan(undefined, versions, 3);
    expect(planBefore(third, versions, 2)).toEqual(versions[1]);
    expect(planBefore(third, versions, 3)).toBeUndefined();
    expect(planBefore(third, versions, undefined)).toBeUndefined();
    expect(planBefore(showPlan(third, versions, 3), versions.slice(2), 2)).toBeUndefined();
  });
});

test("answers with a note and the open comments, and asks for one of them", () => {
  const revise = { id: "edit", decision: "revise" } as const;
  expect(planAnswer(2, revise, " ", [])).toBeUndefined();
  expect(planAnswer(2, revise, " Slower ", ["a"])).toEqual({
    version: 2,
    decision: "revise",
    optionId: "edit",
    note: "Slower",
    comments: ["a"],
  });
  expect(planAnswer(2, { decision: "deny" }, "", ["a"])).toEqual({ version: 2, decision: "deny" });
});

test("says in words what changed and how the plan stands", () => {
  const steps = comparePlans(plan("a", "b", "c"), plan("c:New", "a", "x"));
  expect(describePlanStep(steps[1]!, translate, "en")).toBe("Moved from 1");
  expect(describePlanChanges(steps, 1, translate, "en")).toBe(
    "Changes since version 1: 1 added, 1 removed, 1 reworded, 1 moved",
  );
  expect(describePlanChanges([], 1, translate)).toBe("No step changed since version 1.");
  expect(describePlanStatus("open", "approve", translate)).toBeUndefined();
  expect(describePlanStatus("answered", "deny", translate)).toBe("Rejected");
  expect(describePlanStatus("answered", undefined, translate)).toBe("Answered");
});
