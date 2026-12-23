import "@culmen/css/plan.css";
import { describePlan } from "@culmen/conformance/plan";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vitest";
import { Plan, type PlanProps } from "./plan.tsx";

describePlan((props, container) => {
  const dispose = render(() => <Plan {...props} />, container);
  flush();
  return dispose;
});

test("keeps the elements of its steps when a new plan changes one", () => {
  const host = document.createElement("div");
  const [steps, setSteps] = createSignal<PlanProps["steps"]>([
    { label: "Copy", status: "running" },
    { label: "Compare", status: "pending" },
  ]);
  const dispose = render(() => <Plan title="Plan" steps={steps()} />, host);
  flush();
  const before = [...host.querySelectorAll("li")];
  setSteps([
    { label: "Copy", status: "done" },
    { label: "Compare", status: "running" },
  ]);
  flush();
  const after = [...host.querySelectorAll("li")];
  expect(after.map((step) => step.dataset.status)).toEqual(["done", "running"]);
  for (const [index, step] of after.entries()) expect(step).toBe(before[index]);
  dispose();
});
