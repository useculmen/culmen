import "@culmen/css/stepper.css";
import { describeStepper, stepperFixture } from "@culmen/conformance/stepper";
import { useState } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Stepper, type StepperStep } from "./index.ts";

describeStepper(({ class: className, ...props }, container) =>
  mount(<Stepper {...stepperFixture} {...props} className={className} />, container),
);

let dispose = () => {};

const states = () =>
  [...document.querySelectorAll<HTMLElement>(".culmen-stepper__step")].map(
    (step) => step.dataset["state"],
  );

const buttons = () => [...document.querySelectorAll("button")].map((step) => step.textContent);

afterEach(() => dispose());

test("moves the current step when current changes, and completes every step past the end", () => {
  const changing = mountWith(
    0,
    (current) => <Stepper steps={stepperFixture.steps} current={current} aria-label="Checkout" />,
    document.body,
  );
  dispose = changing.dispose;
  expect(document.querySelector("nav")!.getAttribute("aria-label")).toBe("Checkout");
  expect(states()).toEqual(["current", "upcoming", "upcoming", "upcoming"]);
  changing.set(4);
  expect(states()).toEqual(["complete", "complete", "complete", "complete"]);
});

const steps: StepperStep[] = [
  { label: "Account" },
  { label: "Address", description: "The postcode is missing", invalid: true },
  { label: "Payment" },
  { label: "Review", reachable: true },
];

const Moving = () => {
  const [current, setCurrent] = useState(2);
  return <Stepper steps={steps} current={current} onCurrentChange={setCurrent} />;
};

test("goes back to an earlier step by key, and marks one that needs attention", async () => {
  dispose = mount(<Moving />, document.body);
  expect(buttons()).toEqual(["Account", "Address", "Payment", "Review"]);
  expect(document.querySelector("[data-invalid]")!.textContent).toBe(
    "AddressNeeds attentionThe postcode is missing",
  );
  const address = document.querySelectorAll("button")[1]!;
  expect(address).toHaveAccessibleDescription("Needs attention The postcode is missing");
  address.focus();
  await userEvent.keyboard("{Enter}");
  expect(states()).toEqual(["complete", "current", "upcoming", "upcoming"]);
  expect(buttons()).toEqual(["Account", "Address", "Review"]);
  expect(document.activeElement!.textContent).toBe("Address");
  expect(document.activeElement!.ariaDisabled).toBe("true");
});

test("stays on its step when the app keeps it, and keeps its own words for undefined props", async () => {
  const change = vi.fn();
  dispose = mount(
    <Stepper
      steps={steps}
      current={2}
      onCurrentChange={change}
      {...({ orientation: undefined } as object)}
      completedLabel={undefined}
      aria-label={undefined}
    />,
    document.body,
  );
  const root = document.querySelector("nav")!;
  expect(root.getAttribute("aria-label")).toBe("Progress");
  expect(root.dataset["orientation"]).toBe("horizontal");
  await userEvent.click(document.querySelectorAll("button")[0]!);
  document.querySelectorAll("button")[2]!.click();
  expect(change.mock.calls.map(([step, { reason, source }]) => [step, reason, source])).toEqual([
    [0, "step-press", "mouse"],
  ]);
  expect(states()).toEqual(["complete", "complete", "current", "upcoming"]);
});
