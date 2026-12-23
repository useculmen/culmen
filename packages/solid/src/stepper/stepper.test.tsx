import "@culmen/css/stepper.css";
import { describeStepper, stepperFixture } from "@culmen/conformance/stepper";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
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

const buttons = () => [...document.querySelectorAll("button")].map((step) => step.textContent);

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

test("goes back to an earlier step by key, and marks one that needs attention", async () => {
  const [current, setCurrent] = createSignal(2);
  dispose = render(
    () => (
      <Stepper
        steps={[
          { label: "Account" },
          { label: "Address", description: "The postcode is missing", invalid: true },
          { label: "Payment" },
          { label: "Review", reachable: true },
        ]}
        current={current()}
        onCurrentChange={setCurrent}
      />
    ),
    document.body,
  );
  flush();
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
