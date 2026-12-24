import "@culmen/css/flow-walkthrough.css";
import { describeFlowWalkthrough, walkthroughSteps } from "@culmen/conformance/flow-walkthrough";
import { flushSync } from "react-dom";
import type { ReactNode } from "react";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { FlowWalkthrough } from "./flow-walkthrough.tsx";

describeFlowWalkthrough(({ class: className, ...props }, container) =>
  mount(
    <FlowWalkthrough
      aria-label="How Acme works"
      steps={walkthroughSteps}
      {...props}
      className={className}
    />,
    container,
  ),
);

const show = <T,>(first: T, view: (given: T) => ReactNode) => {
  const host = document.body.appendChild(document.createElement("div"));
  const { dispose, set } = mountWith(first, view, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  return set;
};

test("shows a step's image, and draws the other screens out of reach", () => {
  const image =
    "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='32' height='40'/>";
  show(null, () => (
    <FlowWalkthrough
      aria-label="How Acme works"
      steps={[
        { id: "a", title: "Sign in", image, alt: "The sign-in form" },
        { id: "b", title: "Home" },
      ]}
    >
      {(step) => <button type="button">{step.title} button</button>}
    </FlowWalkthrough>
  ));
  expect(document.querySelector("img")!.getAttribute("alt")).toBe("The sign-in form");
  expect(document.querySelector("[inert]")!.textContent).toBe("Home button");
});

const press = (name: string) => {
  const button = [...document.querySelectorAll("button")].find(
    ({ textContent, ariaLabel }) => (ariaLabel ?? textContent) === name,
  )!;
  flushSync(() => button.click());
};

test("goes back only to steps it showed, and stops playing when the app closes the step", () => {
  const asked: (string | null)[] = [];
  const setStep = show<string | null>("plan", (step) => (
    <FlowWalkthrough
      aria-label="How Acme works"
      steps={walkthroughSteps}
      step={step}
      onStepChange={(next) => void asked.push(next)}
    />
  ));
  press("Pro");
  press("Pro");
  setStep("pay");
  press("Previous");
  setStep("plan");
  press("Previous");
  setStep("home");
  press("Previous");
  expect(asked).toEqual(["pay", "pay", "plan", null, null]);
  setStep("sign-up");
  press("Play");
  expect(document.body.textContent).toContain("Pause");
  setStep(null);
  expect(document.body.textContent).not.toContain("Pause");
});

test("draws no screen again when a person points, moves on or gets the same steps again", async () => {
  const drawn = vi.fn<(id: string) => void>();
  const draw = ({ id, title }: { id: string; title: string }) => {
    drawn(id);
    return title;
  };
  const set = show(0, () => (
    <FlowWalkthrough
      aria-label="How Acme works"
      steps={walkthroughSteps.map((step) => ({ ...step }))}
    >
      {draw}
    </FlowWalkthrough>
  ));
  await userEvent.hover(document.querySelector(".culmen-flow-walkthrough__step")!);
  await expect.poll(() => document.querySelector("path[data-lit]")).not.toBeNull();
  drawn.mockClear();
  await userEvent.unhover(document.querySelector(".culmen-flow-walkthrough__step")!);
  press("Play");
  set(1);
  expect(document.querySelector("[aria-current=step][data-current]")).not.toBeNull();
  expect(drawn).not.toHaveBeenCalled();
});
