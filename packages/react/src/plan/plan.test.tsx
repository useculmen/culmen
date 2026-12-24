import "@culmen/css/plan.css";
import { describePlan } from "@culmen/conformance/plan";
import { expect, test } from "vitest";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Plan } from "./plan.tsx";
import type { PlanProps } from "./types.ts";

describePlan(({ class: className, ...props }, container) =>
  mount(<Plan {...props} className={className} />, container),
);

test("keeps the elements of its steps when a new plan changes one", () => {
  const host = document.createElement("div");
  const { dispose, set } = mountWith<PlanProps["steps"]>(
    [
      { label: "Copy", status: "running" },
      { label: "Compare", status: "pending" },
    ],
    (steps) => <Plan title="Plan" steps={steps} />,
    host,
  );
  const before = [...host.querySelectorAll("li")];
  set([
    { label: "Copy", status: "done" },
    { label: "Compare", status: "running" },
  ]);
  const after = [...host.querySelectorAll("li")];
  expect(after.map((step) => step.dataset.status)).toEqual(["done", "running"]);
  for (const [index, step] of after.entries()) expect(step).toBe(before[index]);
  dispose();
});
