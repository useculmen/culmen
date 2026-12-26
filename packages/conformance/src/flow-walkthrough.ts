import "@culmen/tokens/theme.css";
import { propCases, type ChangeDetails, type SpecProps } from "@culmen/core";
import type { FlowStep } from "@culmen/core/engines/walkthrough";
import spec from "@culmen/core/specs/flow-walkthrough";
import axe from "axe-core";
import { afterEach, beforeAll, describe, expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { renderMarkup, structure, type Structure } from "./markup.ts";

export const walkthroughSteps: FlowStep[] = [
  {
    id: "sign-up",
    stage: "Registration",
    title: "Create an account",
    description: "A name, an email address and a password.",
  },
  {
    id: "plan",
    stage: "Billing",
    title: "Pick a plan",
    description: "Free goes straight in. Pro asks for a card first.",
    next: [
      { to: "home", label: "Free" },
      { to: "pay", label: "Pro" },
    ],
  },
  {
    id: "pay",
    stage: "Billing",
    title: "Pay for Pro",
    description: "A declined card leads back to the plans.",
    next: [
      { to: "home", label: "Paid" },
      { to: "plan", label: "Card declined" },
    ],
  },
  {
    id: "home",
    stage: "Everyday use",
    title: "Use the app",
    description: "The workspace is ready.",
  },
];

export interface FlowWalkthroughContract extends SpecProps<typeof spec> {
  class?: string;
  "aria-label"?: string;
  steps?: readonly FlowStep[];
  step?: string | null;
  defaultStep?: string | null;
  onStepChange?: (step: string | null, details: ChangeDetails) => void;
}

export type Render = (props: FlowWalkthroughContract, container: HTMLElement) => () => void;

const longFlow = Array.from({ length: 40 }, (_, index): FlowStep => ({
  id: String(index),
  stage: `Stage ${Math.floor(index / 5) + 1}`,
  title: `Step ${index + 1}`,
}));

const placement = new Set(["style", "d"]);

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(([name]) => !placement.has(name)),
  ),
  children: node.children.map(contract),
});

const press = (root: HTMLElement, name: string) =>
  userEvent.click(page.elementLocator(root).getByRole("button", { name, exact: true }));

const caption = (root: HTMLElement) =>
  root.querySelector(".culmen-flow-walkthrough__name")!.textContent;

const buttons = (root: HTMLElement) =>
  [...root.querySelectorAll(".culmen-flow-walkthrough__controls button")].map(
    ({ textContent }) => textContent,
  );

const measured = (root: HTMLElement) =>
  expect.poll(() => root.querySelector("[data-still]")).toBeNull();

export function describeFlowWalkthrough(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");
  document.body.style.background = "var(--culmen-color-bg-canvas)";

  beforeAll(() => page.viewport(1280, 900));

  const mount = (props: FlowWalkthroughContract = {}) => {
    const host = document.createElement("main");
    document.body.append(host);
    disposers.push(render(props, host));
    return host.querySelector<HTMLElement>(".culmen-flow-walkthrough")!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const cases: FlowWalkthroughContract[] = [{}, ...propCases(spec)];

  describe.each(["light", "dark"])("FlowWalkthrough in %s mode", (mode) => {
    test.each([...cases, { defaultStep: "plan" }])("%j passes axe", async (props) => {
      document.body.dataset.mode = mode;
      mount(props);
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("FlowWalkthrough spec conformance", () => {
    test.each(cases)("renders the markup in the spec with %j", (props) => {
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)(props, expected));
      expect(contract(structure(mount(props)))).toEqual(
        contract(structure(expected.firstElementChild!)),
      );
    });

    test("defines every documented CSS variable and forwards class", () => {
      const root = mount({ class: "app-flow" });
      const style = getComputedStyle(root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
      expect(root.classList.contains("app-flow")).toBe(true);
    });
  });

  describe.runIf(scripted)("FlowWalkthrough behavior", () => {
    test("draws a landscape screen wider than a portrait one", () => {
      const [portrait, landscape] = spec.props.shape.type.map(
        (shape) =>
          mount({ shape }).querySelector<HTMLElement>(".culmen-flow-walkthrough__step")!
            .offsetWidth,
      );
      expect(landscape).toBeGreaterThan(portrait!);
    });

    test("starts at the first step, waits at a branch and goes the way that is chosen", async () => {
      const change = vi.fn<NonNullable<FlowWalkthroughContract["onStepChange"]>>();
      const root = mount({ onStepChange: change });
      expect(caption(root)).toBe("Whole flow");
      expect(buttons(root)).toEqual(["Play"]);
      await press(root, "Start at Create an account");
      expect(caption(root)).toBe("Create an account");
      expect(root.querySelector('[aria-current="step"].culmen-flow-walkthrough__step')).toBe(
        root.querySelector(".culmen-flow-walkthrough__step"),
      );
      await press(root, "Next");
      expect(buttons(root)).toEqual(["Whole flow", "Previous", "Play", "Free", "Pro"]);
      await press(root, "Pro");
      await press(root, "Card declined");
      expect(caption(root)).toBe("Pick a plan");
      await press(root, "Previous");
      expect(caption(root)).toBe("Pay for Pro");
      await press(root, "Whole flow");
      expect(change.mock.calls.map(([step, { reason }]) => [step, reason])).toEqual([
        ["sign-up", "step-press"],
        ["plan", "next-press"],
        ["pay", "next-press"],
        ["plan", "next-press"],
        ["pay", "previous-press"],
        [null, "flow-press"],
      ]);
    });

    test("brings the step into view and dims the others", async () => {
      const root = mount({ defaultStep: "pay" });
      await measured(root);
      const view = root.querySelector(".culmen-flow-walkthrough__view")!.getBoundingClientRect();
      const step = root.querySelector("[data-current]")!.getBoundingClientRect();
      expect(step.left).toBeGreaterThan(view.left);
      expect(step.right).toBeLessThan(view.right);
      expect(step.top).toBeGreaterThan(view.top);
      expect(step.bottom).toBeLessThan(view.bottom);
      expect(root.querySelectorAll(".culmen-flow-walkthrough__step[data-quiet]")).toHaveLength(3);
    });

    test("plays by itself only after Play, and stops at a branch", async () => {
      const root = mount();
      vi.useFakeTimers();
      onTestFinished(() => void vi.useRealTimers());
      const play = [...root.querySelectorAll("button")].find(
        ({ textContent }) => textContent === "Play",
      )!;
      await vi.advanceTimersByTimeAsync(60_000);
      expect(caption(root)).toBe("Whole flow");
      play.click();
      await vi.advanceTimersByTimeAsync(100);
      expect(caption(root)).toBe("Create an account");
      expect(play.textContent).toBe("Pause");
      await vi.advanceTimersByTimeAsync(60_000);
      expect(caption(root)).toBe("Pick a plan");
      root
        .querySelector<HTMLElement>(".culmen-flow-walkthrough__controls > :nth-child(4)")!
        .click();
      await vi.advanceTimersByTimeAsync(60_000);
      expect(caption(root)).toBe("Use the app");
      expect(play.textContent).toBe("Play");
    });

    test("keeps the step when the app holds it or refuses the change", async () => {
      const held = mount({ step: "plan" });
      await press(held, "Pro");
      expect(caption(held)).toBe("Pick a plan");
      const refused = mount({ defaultStep: "plan", onStepChange: (_, { cancel }) => cancel() });
      await press(refused, "Pro");
      expect(caption(refused)).toBe("Pick a plan");
    });

    test("stops playing when the app does not follow", async () => {
      const root = mount({ step: "sign-up", onStepChange: () => {} });
      vi.useFakeTimers();
      onTestFinished(() => void vi.useRealTimers());
      const play = [...root.querySelectorAll("button")].find(
        ({ textContent }) => textContent === "Play",
      )!;
      play.click();
      await vi.advanceTimersByTimeAsync(100);
      expect(play.textContent).toBe("Pause");
      await vi.advanceTimersByTimeAsync(30_000);
      await expect.poll(() => play.textContent).toBe("Play");
    });

    test("moves focus to Play when the pressed button goes away", async () => {
      const root = mount();
      await press(root, "Start at Use the app");
      await expect.poll(() => document.activeElement?.textContent).toBe("Play");
    });

    test("opens a flow that is too big to read on its stages", async () => {
      const root = mount({ steps: longFlow });
      await expect
        .poll(() => root.querySelectorAll(".culmen-flow-walkthrough__step").length)
        .toBe(8);
      await press(root, "Look closer at Stage 2");
      expect(caption(root)).toBe("Stage 2");
      expect(
        root.querySelectorAll(".culmen-flow-walkthrough__step:not([data-quiet])"),
      ).toHaveLength(5);
      expect(root.querySelectorAll('[aria-label^="Start at"]')).toHaveLength(5);
      await press(root, "Start at Step 7");
      expect(caption(root)).toBe("Step 7");
      await press(root, "Whole flow");
      await press(root, "Show screens");
      expect(root.querySelectorAll(".culmen-flow-walkthrough__step")).toHaveLength(40);
    });

    test("says where each step leads", () => {
      const button = mount().querySelector<HTMLElement>('[aria-label="Start at Pay for Pro"]')!;
      expect(document.getElementById(button.getAttribute("aria-describedby")!)!.textContent).toBe(
        "Leads to Use the app (Paid) and Pick a plan (Card declined)",
      );
    });

    test("runs down in a narrow space", async () => {
      await page.viewport(320, 700);
      onTestFinished(() => page.viewport(1280, 900));
      const root = mount();
      const tops = () =>
        ["sign-up", "plan", "home"].map((_, index) => {
          const item = root.querySelectorAll(".culmen-flow-walkthrough__step")[
            index === 2 ? 3 : index
          ]!;
          return item.getBoundingClientRect().top;
        });
      await expect.poll(() => new Set(tops()).size).toBe(3);
      expect(tops()).toEqual(tops().toSorted((a, b) => a - b));
      expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
    });
  });
}
