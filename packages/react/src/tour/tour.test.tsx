import "@culmen/css/tour.css";
import { describeTour } from "@culmen/conformance/tour";
import { StrictMode, useRef, useState } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Tour, type TourStep } from "./index.ts";

describeTour(({ class: className, ...props }, container) =>
  mount(<Tour defaultOpen {...props} className={className} />, container),
);

describe("in StrictMode", () => {
  describeTour(({ class: className, ...props }, container) =>
    mount(
      <StrictMode>
        <Tour defaultOpen {...props} className={className} />
      </StrictMode>,
      container,
    ),
  );
});

const disposers: (() => void)[] = [];

afterEach(() => {
  for (const dispose of disposers.splice(0)) dispose();
});

const steps = [
  { title: "One", description: "First" },
  { title: "Two", description: "Second" },
];

const card = () => document.querySelector<HTMLElement>(".culmen-tour");
const text = () => card()?.textContent ?? "";
const press = (name: string) => userEvent.click(page.getByRole("button", { name, exact: true }));

const Asked = ({ shown }: { shown: TourStep[] }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Start</button>
      <Tour steps={shown} open={open} onOpenChange={setOpen} />
    </>
  );
};

test("starts at the first step each time it opens, and stays shut without steps", async () => {
  const { dispose, set } = mountWith(
    steps,
    (shown) => (
      <StrictMode>
        <Asked shown={shown} />
      </StrictMode>
    ),
    document.body,
  );
  disposers.push(dispose);
  expect(card()).toBe(null);
  await press("Start");
  await expect.poll(() => document.activeElement?.textContent).toBe("Next");
  await press("Next");
  await press("Done");
  await expect.poll(card).toBe(null);
  await expect
    .poll(() => document.activeElement)
    .toBe(page.getByRole("button", { name: "Start" }).element());
  await press("Start");
  await expect.element(page.getByRole("dialog", { name: "One" })).toBeVisible();
  set([]);
  await expect.poll(card).toBe(null);
  expect(document.querySelector(".culmen-tour__spotlight")).toBe(null);
});

test("stays on its step and leaves the page where it is when the text changes", async () => {
  await page.viewport(1280, 800);
  const app = document.body.appendChild(document.createElement("main"));
  app.innerHTML = '<button id="top">Find</button><div style="block-size: 200rem"></div>';
  const { dispose, set } = mountWith(
    "One",
    (word) => (
      <Tour
        defaultOpen
        steps={[
          { title: word, description: "First" },
          {
            target: () => app.querySelector("button"),
            title: `${word} more`,
            description: "Second",
          },
        ]}
      />
    ),
    document.body,
  );
  disposers.push(dispose);
  await expect.poll(text).toContain("First");
  await press("Next");
  expect(text()).toContain("Second");
  scrollTo(0, 1500);
  set("Two");
  expect(text()).toContain("Two more");
  await new Promise((resolve) => setTimeout(resolve, 200));
  expect(scrollY).toBe(1500);
  scrollTo(0, 0);
});

const lit = () => document.querySelector(".culmen-tour__spotlight")!.getBoundingClientRect();

const LateTarget = () => {
  const [step, setStep] = useState(0);
  const target = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Tour
        defaultOpen
        step={step}
        onStepChange={setStep}
        steps={[steps[0]!, { ...steps[1]!, target: () => target.current }]}
      />
      {step === 1 && (
        <button ref={target} style={{ inlineSize: "90px", blockSize: "30px" }}>
          Filter
        </button>
      )}
    </>
  );
};

test("lights a target that the app draws together with its step", async () => {
  disposers.push(mount(<LateTarget />, document.body));
  await expect.poll(text).toContain("First");
  await press("Next");
  await expect.poll(() => lit().width).toBe(98);
});

test("stays on the step and stays open that the app holds", async () => {
  const change = vi.fn();
  disposers.push(
    mount(
      <Tour open step={0} steps={steps} onOpenChange={change} onStepChange={change} />,
      document.body,
    ),
  );
  await expect.poll(text).toContain("First");
  await press("Next");
  await press("Skip");
  await userEvent.keyboard("{Escape}");
  expect(change.mock.calls.map(([to, { reason }]) => [to, reason])).toEqual([
    [1, "next-press"],
    [false, "skip-press"],
    [false, "escape-key"],
  ]);
  expect(text()).toContain("First");
  expect(card()!.matches(":popover-open")).toBe(true);
  expect(card()!.contains(document.activeElement)).toBe(true);
});
