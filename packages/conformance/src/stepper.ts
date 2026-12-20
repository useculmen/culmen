import spec from "@culmen/core/specs/stepper";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticRender } from "./static.ts";

export type Render = StaticRender<typeof spec>;

export const stepperFixture = {
  steps: [{ label: "Cart" }, { label: "Delivery" }, { label: "Payment" }, { label: "Review" }],
  current: 1,
} as const;

const steps = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLElement>(".culmen-stepper__step"),
];

const marker = (step: HTMLElement) => step.querySelector<HTMLElement>(".culmen-stepper__marker")!;

const content = (element: HTMLElement) => getComputedStyle(element, "::before").content;

const tops = (root: HTMLElement) =>
  new Set(steps(root).map((step) => Math.round(marker(step).getBoundingClientRect().top)));

export function describeStepper(render: Render) {
  const mount = describeStatic(spec, render);

  describe("Stepper", () => {
    test("is a named landmark that holds an ordered list with the current step marked", () => {
      const root = mount();
      expect(root.localName).toBe("nav");
      expect(root.getAttribute("aria-label")).toBe("Progress");
      expect(root.querySelector("ol")!.children.length).toBe(4);
      expect(steps(root).map((step) => step.getAttribute("aria-current"))).toEqual([
        null,
        "step",
        null,
        null,
      ]);
    });

    test("says in text that the steps before the current one are completed", () => {
      expect(steps(mount()).map((step) => step.textContent)).toEqual([
        "CartCompleted",
        "Delivery",
        "Payment",
        "Review",
      ]);
    });

    test("numbers each step, and shows a check and a filled marker once it is complete", () => {
      const [complete, current, upcoming] = steps(mount()).map(marker);
      expect(content(complete!)).toBe('"✓"');
      expect(content(current!)).toBe("counter(culmen-step)");
      expect(getComputedStyle(complete!).backgroundColor).not.toBe(
        getComputedStyle(current!).backgroundColor,
      );
      expect(getComputedStyle(current!).borderColor).not.toBe(
        getComputedStyle(upcoming!).borderColor,
      );
    });

    test("lays the steps in a row, or in a column when vertical", () => {
      expect(tops(mount()).size).toBe(1);
      expect(tops(mount({ orientation: "vertical" })).size).toBe(4);
    });

    test("joins each step to the next with a line", () => {
      const all = steps(mount());
      expect(getComputedStyle(all[0]!, "::after").content).toBe('""');
      expect(getComputedStyle(all.at(-1)!, "::after").content).toBe("none");
    });
  });
}
