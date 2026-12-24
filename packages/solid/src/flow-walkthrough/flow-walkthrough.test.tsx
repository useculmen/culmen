import "@culmen/css/flow-walkthrough.css";
import { describeFlowWalkthrough, walkthroughSteps } from "@culmen/conformance/flow-walkthrough";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vitest";
import { FlowWalkthrough } from "./flow-walkthrough.tsx";

describeFlowWalkthrough((props, container) => {
  const dispose = render(
    () => <FlowWalkthrough aria-label="How Acme works" steps={walkthroughSteps} {...props} />,
    container,
  );
  flush();
  return dispose;
});

test("shows a step's image, and draws the other screens out of reach", () => {
  const image =
    "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='32' height='40'/>";
  const dispose = render(
    () => (
      <FlowWalkthrough
        aria-label="How Acme works"
        steps={[
          { id: "a", title: "Sign in", image, alt: "The sign-in form" },
          { id: "b", title: "Home" },
        ]}
      >
        {(step) => <button type="button">{step.title} button</button>}
      </FlowWalkthrough>
    ),
    document.body,
  );
  flush();
  expect(document.querySelector("img")!.getAttribute("alt")).toBe("The sign-in form");
  expect(document.querySelector("[inert]")!.textContent).toBe("Home button");
  dispose();
});

const press = (name: string) => {
  const button = [...document.querySelectorAll("button")].find(
    ({ textContent, ariaLabel }) => (ariaLabel ?? textContent) === name,
  )!;
  button.click();
  flush();
};

test("goes back only to steps it showed, and stops playing when the app closes the step", async () => {
  const [step, setStep] = createSignal<string | null>("plan");
  const asked: (string | null)[] = [];
  const dispose = render(
    () => (
      <FlowWalkthrough
        aria-label="How Acme works"
        steps={walkthroughSteps}
        step={step()}
        onStepChange={(next) => void asked.push(next)}
      />
    ),
    document.body,
  );
  flush();
  const show = (next: string | null) => {
    setStep(next);
    flush();
  };
  press("Pro");
  press("Pro");
  show("pay");
  press("Previous");
  show("plan");
  press("Previous");
  show("home");
  press("Previous");
  expect(asked).toEqual(["pay", "pay", "plan", null, null]);
  show("sign-up");
  press("Play");
  expect(document.body.textContent).toContain("Pause");
  show(null);
  expect(document.body.textContent).not.toContain("Pause");
  dispose();
});
