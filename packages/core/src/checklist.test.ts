import { expect, test } from "vitest";
import { checklistProgress } from "./checklist.ts";

test("counts the tasks that are not optional and finds the next one a person can do", () => {
  expect(
    checklistProgress([
      { id: "profile", status: "done" },
      { id: "theme", status: "pending", optional: true },
      { id: "billing", status: "pending", disabled: true },
      { id: "invite", status: "pending" },
      { id: "import", status: "done", optional: true },
    ]),
  ).toEqual({ done: 1, total: 3, isComplete: false, next: "invite" });
});

test("is complete once every required task is done, and never without one", () => {
  expect(
    checklistProgress([
      { id: "profile", status: "done" },
      { id: "theme", status: "pending", optional: true },
    ]),
  ).toEqual({ done: 1, total: 1, isComplete: true, next: undefined });
  const nothing = { done: 0, total: 0, isComplete: false, next: undefined };
  expect(checklistProgress([])).toEqual(nothing);
  expect(checklistProgress([{ id: "theme", status: "done", optional: true }])).toEqual(nothing);
});
