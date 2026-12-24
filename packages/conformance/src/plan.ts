import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/plan";
import {
  planStepIcons,
  planStepStatuses,
  propCases,
  type PlanStep,
  type SpecProps,
} from "@culmen/core";
import axe from "axe-core";
import { drawnIcon, renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";
import { commands, server } from "vitest/browser";

export interface PlanContract extends SpecProps<typeof spec> {
  title: string;
  steps: readonly PlanStep[];
  class?: string;
}

export type Render = (props: PlanContract, container: HTMLElement) => () => void;

export const planFixture: readonly PlanStep[] = [
  { label: "Read the issue", status: "done" },
  { label: "Write the fix", status: "running" },
  { label: "Run the tests", status: "pending" },
];

const everyStatus: readonly PlanStep[] = planStepStatuses.map((status) => ({
  label: `A ${status} step`,
  status,
}));

export const withoutSteps = (props: Partial<PlanContract>) =>
  Object.fromEntries(Object.entries(props).filter(([name]) => name !== "steps"));

const host = () => {
  const element = document.createElement("main");
  element.style.cssText =
    "inline-size: 20rem; padding: 1rem; background: var(--culmen-color-bg-canvas)";
  document.body.append(element);
  return element;
};

export function describePlan(render: Render, { stepsFromProps = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (overrides: Partial<PlanContract> = {}) => {
    const element = host();
    disposers.push(
      render({ title: "Fix the flaky test", steps: planFixture, ...overrides }, element),
    );
    const root = element.querySelector<HTMLElement>(".culmen-plan")!;
    return { root, steps: [...root.querySelectorAll<HTMLElement>(".culmen-plan__step")] };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const cases = propCases(spec);

  describe.each(["light", "dark"])("Plan in %s mode", (mode) => {
    test.each(cases.map((props) => [JSON.stringify(props), props] as const))(
      "%s passes axe",
      async (_, props) => {
        document.body.dataset.mode = mode;
        mount(props);
        const { violations } = await axe.run(document.body);
        expect(violations.map((violation) => violation.id)).toEqual([]);
      },
    );

    test.runIf(stepsFromProps)("passes axe with every step status", async () => {
      document.body.dataset.mode = mode;
      mount({ steps: everyStatus });
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("Plan spec conformance", () => {
    test.each(cases.map((props) => [JSON.stringify(props), props] as const))(
      "renders the markup in the spec with %s",
      (_, props) => {
        const { root } = mount(props);
        const expected = document.createElement("div");
        const { steps: _steps, ...markupProps } = {
          title: "Fix the flaky test",
          steps: [],
          ...props,
        };
        disposers.push(renderMarkup(spec)(markupProps, expected));
        expect(structure(root)).toEqual(structure(expected.firstElementChild!));
      },
    );

    test("is a region named by its title, with the current step marked", () => {
      const { root, steps } = mount();
      const title = document.getElementById(root.getAttribute("aria-labelledby")!)!;
      expect(title.textContent).toBe("Fix the flaky test");
      expect(steps.map((step) => step.getAttribute("aria-current"))).toEqual([null, "step", null]);
    });

    test.runIf(stepsFromProps)("marks a step that waits for the person as the current one", () => {
      const { steps } = mount({
        steps: [
          { label: "Write the fix", status: "done" },
          { label: "Merge it", status: "waiting" },
          { label: "Deploy", status: "canceled" },
        ],
      });
      expect(steps.map((step) => step.getAttribute("aria-current"))).toEqual([null, "step", null]);
      expect(steps.map((step) => step.querySelector(".culmen-plan__status")!.textContent)).toEqual([
        "Done",
        "Waiting for you",
        "Canceled",
      ]);
    });

    test("says each step's status in text, not only with its marker", () => {
      const { steps } = mount();
      expect(steps.map((step) => step.querySelector(".culmen-plan__status")!.textContent)).toEqual([
        "Done",
        "In progress",
        "Not started",
      ]);
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount().root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the root", () => {
      const { root } = mount({ class: "app-plan" });
      expect(root.classList.contains("culmen-plan")).toBe(true);
      expect(root.classList.contains("app-plan")).toBe(true);
    });

    test.runIf(stepsFromProps)("gives every status its own icon", () => {
      const icons = mount({ steps: everyStatus }).steps.map((step) => drawnIcon(step));
      expect(icons).toEqual(planStepStatuses.map((status) => planStepIcons[status].name));
      expect(new Set(icons).size).toBe(planStepStatuses.length);
    });

    test.runIf(server.browser === "chromium")(
      "keeps its icons still when the user prefers reduced motion",
      async () => {
        await commands.emulateReducedMotion(true);
        try {
          for (const step of mount().steps)
            expect(
              getComputedStyle(step.querySelector(".culmen-plan__marker")!).animationName,
            ).toBe("none");
        } finally {
          await commands.emulateReducedMotion(false);
        }
      },
    );

    test("spins only the marker of the step in progress", () => {
      const moving = mount().steps.map(
        (step) => getComputedStyle(step.querySelector(".culmen-plan__marker")!).animationName,
      );
      expect(moving.map((name) => name !== "none")).toEqual([false, true, false]);
    });
  });

  describe("Plan in forced colors", () => {
    test.runIf(server.browser === "chromium")("keeps the markers visible", async () => {
      await commands.emulateForcedColors(true);
      try {
        for (const step of mount().steps) {
          const style = getComputedStyle(step.querySelector(".culmen-plan__marker")!);
          expect(style.stroke).not.toBe("none");
          expect(style.color).not.toBe("rgba(0, 0, 0, 0)");
        }
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });
}
