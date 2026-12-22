import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/usage-budget";
import type { BudgetTone } from "@culmen/core";
import axe from "axe-core";
import { afterEach, describe, expect, test } from "vitest";
import { renderMarkup, structure, type Structure } from "./markup.ts";

export interface UsageBudgetContract {
  label: string;
  used: number;
  limit: number;
  warnAt?: number;
  format?: Intl.NumberFormatOptions;
  class?: string;
}

export const usageBudgetFixture: UsageBudgetContract = {
  label: "Tool calls",
  used: 42,
  limit: 50,
};

export type Render = (props: UsageBudgetContract, container: HTMLElement) => () => void;

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(([name]) => name !== "style" && name !== "data-slot"),
  ),
  children: node.children.map(contract),
});

const text = (root: HTMLElement, part: string) => root.querySelector(`.${part}`)!.textContent;

const filled = (root: HTMLElement) =>
  root.querySelector(".culmen-meter__indicator")!.getBoundingClientRect().width /
  root.querySelector(".culmen-meter__track")!.getBoundingClientRect().width;

const dollars: Intl.NumberFormatOptions = { style: "currency", currency: "USD" };

export function describeUsageBudget(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: Partial<UsageBudgetContract> = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 20rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ ...usageBudgetFixture, ...props }, host));
    return host.querySelector<HTMLElement>(".culmen-usage-budget")!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const uses = scripted ? [10, 42, 62] : [42];

  describe.each(["light", "dark"])("UsageBudget in %s mode", (mode) => {
    test.each(uses)("passes axe with %d of 50 used", async (used) => {
      document.body.dataset.mode = mode;
      mount({ used });
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("UsageBudget spec conformance", () => {
    test("renders the markup in the spec", () => {
      const rendered = mount();
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({}, expected));
      expect(contract(structure(rendered))).toEqual(
        contract(structure(expected.firstElementChild!)),
      );
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the root", () => {
      expect(mount({ class: "app-budget" }).classList.contains("app-budget")).toBe(true);
    });

    test("fills the bar by the share used and says the same in words", () => {
      const root = mount();
      expect(filled(root)).toBeCloseTo(0.84, 2);
      expect(text(root, "culmen-meter__value")).toBe("42 of 50");
      expect(text(root, "culmen-usage-budget__rest")).toBe("8 left");
      expect(root.getAttribute("aria-valuetext")).toBe("42 of 50, 8 left");
    });
  });

  describe.runIf(scripted)("UsageBudget amounts", () => {
    test.each<[Partial<UsageBudgetContract>, BudgetTone]>([
      [{ used: 39 }, "neutral"],
      [{ used: 40 }, "warning"],
      [{ used: 50 }, "danger"],
      [{ used: 51 }, "danger"],
      [{ used: 20, warnAt: 0.4 }, "warning"],
    ])("%o has the tone %s", (props, tone) => {
      expect(mount(props).dataset.tone).toBe(tone);
    });

    test("says how far over the limit the use is, with a full bar", () => {
      const root = mount({ used: 62.5, format: dollars });
      expect(root.getAttribute("aria-valuetext")).toBe("$62.50 of $50.00, $12.50 over");
      expect(root.getAttribute("aria-valuenow")).toBe("50");
      expect(filled(root)).toBe(1);
    });

    test.each<[Partial<UsageBudgetContract>, string]>([
      [{ used: Number.NaN }, "Unknown of 50"],
      [{ limit: Number.NaN }, "42 of Unknown"],
    ])("says that an amount is unknown, with an empty bar, for %o", (props, reading) => {
      const root = mount(props);
      expect(root.getAttribute("aria-valuetext")).toBe(reading);
      expect(root.dataset.tone).toBe("neutral");
      expect(root.outerHTML).not.toContain("NaN");
      expect(root.querySelector(".culmen-usage-budget__rest")).toBeNull();
      expect(filled(root)).toBe(0);
    });

    test.each([
      [0, "$0.00 of $0.00, $0.00 left"],
      [2, "$2.00 of $0.00, $2.00 over"],
    ])("shows a limit of 0 as reached with %d used", (used, reading) => {
      const root = mount({ used, limit: 0, format: dollars });
      expect(root.getAttribute("aria-valuetext")).toBe(reading);
      expect(root.dataset.tone).toBe("danger");
      expect(filled(root)).toBe(1);
    });
  });
}
