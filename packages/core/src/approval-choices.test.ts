import { expect, test } from "vitest";
import { approvalChoices } from "./approval-choices.ts";

const always = { id: "always", label: "Always", decision: "approve", lasting: true } as const;
const once = { id: "once", label: "Once", decision: "approve" } as const;
const branch = { id: "branch", label: "On a branch", decision: "approve" } as const;
const no = { id: "no", label: "No", decision: "deny" } as const;

const partsAndIds = (...given: Parameters<typeof approvalChoices>) =>
  approvalChoices(...given).map(({ part, id }) => [part, id]);

test("puts lasting answers last and keeps the agent's order between equal ones", () => {
  expect(partsAndIds([always, no, once, branch], () => true)).toEqual([
    ["approve", "once"],
    ["approve", "branch"],
    ["deny", "no"],
    ["always", "always"],
  ]);
});

test("a person can always deny, and an answer that is not offered is left out", () => {
  expect(partsAndIds([always, once], (part) => part !== "always")).toEqual([
    ["approve", "once"],
    ["deny", undefined],
  ]);
});

test("without options it gives the usual answers", () => {
  expect(partsAndIds(undefined, (part) => part !== "revise" && part !== "never")).toEqual([
    ["approve", undefined],
    ["deny", undefined],
    ["always", undefined],
  ]);
});
