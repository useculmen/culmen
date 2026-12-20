import "@culmen/css/stepper.css";
import { describeStepper, stepperFixture } from "@culmen/conformance/stepper";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test } from "vitest";
import { Stepper } from "./stepper.tsx";

describeStepper((props, container) => {
  const dispose = render(() => <Stepper {...stepperFixture} {...props} />, container);
  flush();
  return dispose;
});

let dispose = () => {};

const states = () =>
  [...document.querySelectorAll<HTMLElement>(".culmen-stepper__step")].map(
    (step) => step.dataset.state,
  );

afterEach(() => dispose());

test("moves the current step when current changes, and completes every step past the end", () => {
  const [current, setCurrent] = createSignal(0);
  dispose = render(
    () => <Stepper steps={stepperFixture.steps} current={current()} aria-label="Checkout" />,
    document.body,
  );
  flush();
  expect(document.querySelector("nav")!.getAttribute("aria-label")).toBe("Checkout");
  expect(states()).toEqual(["current", "upcoming", "upcoming", "upcoming"]);
  setCurrent(4);
  flush();
  expect(states()).toEqual(["complete", "complete", "complete", "complete"]);
});
