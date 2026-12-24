import "@culmen/tokens/theme.css";
import type { ChangeDetails } from "@culmen/core";
import type { FilterField, FilterGroup } from "@culmen/core/filter";
import spec from "@culmen/core/specs/query-builder";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { renderMarkup } from "./markup.ts";
import { expectNoAxeViolations, shape } from "./overlay.ts";

export const queryBuilderFixture: { fields: FilterField[]; defaultValue: FilterGroup } = {
  fields: [
    { key: "status", label: "Status", options: ["Draft", "Sent", "Paid", "Late"] },
    { key: "customer", label: "Customer" },
    { key: "total", label: "Total", type: "number" },
    { key: "due", label: "Due", type: "date" },
  ],
  defaultValue: {
    match: "all",
    rules: [
      { key: "status", operator: "is", values: ["Sent", "Late"] },
      {
        match: "any",
        rules: [
          { key: "total", operator: "between", values: ["500", "2000"] },
          { key: "customer", operator: "contains", values: ["north"] },
        ],
      },
    ],
  },
};

export interface QueryBuilderContract {
  class?: string;
  defaultValue?: FilterGroup;
  onValueChange?: (value: FilterGroup, details: ChangeDetails) => void;
}

export type Render = (props: QueryBuilderContract, container: HTMLElement) => () => void;

export function describeQueryBuilder(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: QueryBuilderContract = {}, width = "46rem") => {
    const host = document.createElement("main");
    host.style.cssText = `inline-size: ${width}; background: var(--culmen-color-bg-canvas)`;
    document.body.append(host);
    disposers.push(render(props, host));
    const root = host.querySelector<HTMLElement>(".culmen-query-builder")!;
    const named = (name: string) => root.querySelector<HTMLElement>(`[aria-label="${name}"]`)!;
    return {
      root,
      named,
      press: (text: string, within: HTMLElement = root) =>
        userEvent.click(
          [...within.querySelectorAll("button")]
            .filter((button) => button.textContent.trim() === text)
            .at(-1)!,
        ),
      rules: () => root.querySelectorAll<HTMLElement>(".culmen-query-builder__rule"),
    };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  test.each(["light", "dark"])("QueryBuilder passes axe in %s mode", async (mode) => {
    document.body.dataset.mode = mode;
    mount();
    await expectNoAxeViolations();
  });

  describe("QueryBuilder spec conformance", () => {
    test("renders the conditions and groups in the spec part for part", () => {
      const { root } = mount();
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({}, expected));
      expect(shape(root, spec)).toEqual(shape(expected.firstElementChild!, spec));
    });

    test("defines every documented CSS variable and forwards class to the root", () => {
      const { root } = mount({ class: "app-rules" });
      for (const name of spec.cssVars)
        expect(getComputedStyle(root).getPropertyValue(name)).not.toBe("");
      expect(root.classList.contains("app-rules")).toBe(true);
    });

    test.each(["46rem", "20rem"])("keeps every control inside a width of %s", (width) => {
      const { root } = mount({}, width);
      const end = root.getBoundingClientRect().right;
      for (const control of root.querySelectorAll("button, select, input:not([type=hidden])")) {
        const box = control.getBoundingClientRect();
        expect(box.right).toBeLessThanOrEqual(end + 0.5);
        expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
      }
    });
  });

  describe.runIf(scripted)("QueryBuilder behavior", () => {
    test("adds a condition, moves focus to it and says so", async () => {
      const onValueChange = vi.fn();
      const { root, rules, press } = mount({ onValueChange });
      await press("Add condition");
      expect(onValueChange.mock.lastCall?.[0]).toEqual({
        match: "all",
        rules: [
          ...queryBuilderFixture.defaultValue.rules,
          { key: "status", operator: "is", values: [] },
        ],
      });
      expect(rules()[3]!.contains(document.activeElement)).toBe(true);
      expect(root.querySelector(".culmen-query-builder__status")!.textContent).toBe(
        "Condition 3 added",
      );
    });

    test("adds a group that starts with one condition", async () => {
      const onValueChange = vi.fn();
      const { press, rules } = mount({
        onValueChange,
        defaultValue: { match: "all", rules: [] },
      });
      await press("Add group");
      expect(onValueChange.mock.lastCall?.[0]).toEqual({
        match: "all",
        rules: [{ match: "any", rules: [{ key: "status", operator: "is", values: [] }] }],
      });
      expect(rules()).toHaveLength(1);
    });

    test("removes a group with its last condition, and keeps focus in the builder", async () => {
      const onValueChange = vi.fn();
      const { root, named } = mount({ onValueChange });
      const group = () => named("Group 2");
      const removeLast = () =>
        userEvent.click(
          [
            ...group().querySelectorAll<HTMLElement>(
              ".culmen-query-builder__rule .culmen-query-builder__remove",
            ),
          ].at(-1)!,
        );
      await removeLast();
      expect(document.activeElement?.getAttribute("aria-label")).toBe("Remove condition 1");
      await removeLast();
      expect(onValueChange.mock.lastCall?.[0]).toEqual({
        match: "all",
        rules: [queryBuilderFixture.defaultValue.rules[0]],
      });
      expect(root.contains(document.activeElement)).toBe(true);
      await userEvent.click(named("Remove condition 1"));
      expect(onValueChange.mock.lastCall?.[0]).toEqual({ match: "all", rules: [] });
      expect(document.activeElement?.textContent).toContain("Add condition");
    });

    test("starts a condition over when its field changes", async () => {
      const onValueChange = vi.fn();
      const { rules } = mount({ onValueChange });
      await userEvent.selectOptions(rules()[2]!.querySelector("select")!, "Due");
      expect(onValueChange.mock.lastCall?.[0].rules[1].rules[1]).toMatchObject({
        key: "due",
        values: [],
      });
      expect(rules()[2]!.querySelector("input")!.type).toBe("date");
    });
  });
}
