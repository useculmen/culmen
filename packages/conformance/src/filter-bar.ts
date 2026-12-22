import "@culmen/tokens/theme.css";
import type { ChangeDetails } from "@culmen/core";
import type { FilterField, GridFilter } from "@culmen/core/filter";
import spec from "@culmen/core/specs/filter-bar";
import { renderMarkup } from "./markup.ts";
import { expectNoAxeViolations, settle, shape } from "./overlay.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

export const filterBarFixture: {
  fields: FilterField[];
  defaultFilters: GridFilter[];
  resultCount: number;
} = {
  fields: [
    { key: "status", label: "Status", options: ["Todo", "Done", "Backlog"] },
    { key: "points", label: "Points", type: "number" },
    { key: "due", label: "Due", type: "date" },
  ],
  defaultFilters: [{ key: "status", operator: "is", values: ["Todo", "Done"] }],
  resultCount: 12,
};

export interface FilterBarContract {
  class?: string;
  onFiltersChange?: (filters: GridFilter[], details: ChangeDetails) => void;
}

export type Render = (props: FilterBarContract, container: HTMLElement) => () => void;

const editor = () => document.querySelector<HTMLElement>('[role="dialog"][data-open]');
const field = <T extends HTMLElement>(label: string) =>
  [...editor()!.querySelectorAll("label")].find((entry) => entry.textContent!.trim() === label)!
    .control as T;

export function describeFilterBar(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: FilterBarContract = {}) => {
    const host = document.createElement("main");
    host.style.cssText =
      "inline-size: 44rem; padding-block-end: 24rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render(props, host));
    const root = host.querySelector<HTMLElement>(".culmen-filter-bar")!;
    return {
      root,
      trigger: (at: number) =>
        root.querySelectorAll<HTMLButtonElement>(".culmen-filter-bar__trigger")[at]!,
      texts: () =>
        [...root.querySelectorAll(".culmen-filter-bar__text")].map((text) => text.textContent),
    };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("FilterBar in %s mode", (mode) => {
    test("passes axe", async () => {
      document.body.dataset.mode = mode;
      mount();
      await expectNoAxeViolations();
    });

    test.runIf(scripted)("passes axe while a filter is edited", async () => {
      document.body.dataset.mode = mode;
      const { trigger } = mount();
      await userEvent.click(trigger(0));
      await settle();
      expect(editor()).not.toBe(null);
      await expectNoAxeViolations();
    });
  });

  describe("FilterBar spec conformance", () => {
    test("renders the bar in the spec part for part", () => {
      const { root } = mount();
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({}, expected));
      expect(shape(root, spec)).toEqual(shape(expected.firstElementChild!, spec));
    });

    test("reads a set filter as a clause and an unset one as its field", () => {
      const { root, texts } = mount();
      expect(texts()).toEqual(["Status is Todo or Done", "Points", "Due"]);
      expect(root.querySelector('[role="status"]')!.textContent).toBe("12 results");
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount().root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the root", () => {
      expect(mount({ class: "app-filters" }).root.classList.contains("app-filters")).toBe(true);
    });

    test("meets the 24 by 24 CSS pixel target size", () => {
      for (const button of mount().root.querySelectorAll("button")) {
        const { width, height } = button.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });
  });

  describe.runIf(scripted)("FilterBar behavior", () => {
    test("adds and removes values as options are checked", async () => {
      const onFiltersChange = vi.fn();
      const { trigger, texts } = mount({ onFiltersChange });
      await userEvent.click(trigger(0));
      await userEvent.click(field("Done"));
      expect(onFiltersChange.mock.lastCall?.[0]).toEqual([
        { key: "status", operator: "is", values: ["Todo"] },
      ]);
      expect(texts()[0]).toBe("Status is Todo");
      await userEvent.click(field("Todo"));
      expect(onFiltersChange.mock.lastCall?.[0]).toEqual([]);
      expect(texts()[0]).toBe("Status");
      expect(editor()).not.toBe(null);
    });

    test("changes the condition and keeps the values", async () => {
      const onFiltersChange = vi.fn();
      const { trigger } = mount({ onFiltersChange });
      await userEvent.click(trigger(0));
      await userEvent.selectOptions(field("Condition"), "is not");
      expect(onFiltersChange.mock.lastCall?.[0]).toEqual([
        { key: "status", operator: "is-not", values: ["Todo", "Done"] },
      ]);
    });

    test("waits for both ends of a range before it filters", async () => {
      const onFiltersChange = vi.fn();
      const { trigger, texts } = mount({ onFiltersChange });
      await userEvent.click(trigger(1));
      await userEvent.selectOptions(field("Condition"), "is between");
      await userEvent.type(field("From"), "2");
      expect(onFiltersChange).not.toHaveBeenCalled();
      await userEvent.type(field("To"), "8{Enter}");
      expect(onFiltersChange.mock.lastCall?.[0]).toEqual([
        filterBarFixture.defaultFilters[0],
        { key: "points", operator: "between", values: ["2", "8"] },
      ]);
      expect(texts()[1]).toBe("Points is between 2 and 8");
      await vi.waitFor(() => expect(editor()).toBe(null));
      expect(document.activeElement).toBe(trigger(1));
    });

    test("drops a filter that has no value yet when its editor closes", async () => {
      const onFiltersChange = vi.fn();
      const { trigger } = mount({ onFiltersChange });
      await userEvent.click(trigger(1));
      await userEvent.selectOptions(field("Condition"), "is at most");
      await userEvent.keyboard("{Escape}");
      expect(onFiltersChange).not.toHaveBeenCalled();
      await userEvent.click(trigger(1));
      expect(field<HTMLSelectElement>("Condition").value).toBe("at-least");
    });

    test("removes one filter and moves focus to its field", async () => {
      const onFiltersChange = vi.fn();
      const { root, trigger } = mount({ onFiltersChange });
      await userEvent.click(root.querySelector<HTMLElement>(".culmen-filter-bar__remove")!);
      expect(onFiltersChange.mock.lastCall?.[0]).toEqual([]);
      expect(document.activeElement).toBe(trigger(0));
    });

    test("clears every filter and moves focus to the first field", async () => {
      const { root, trigger, texts } = mount();
      await userEvent.click(root.querySelector<HTMLElement>(".culmen-filter-bar__clear")!);
      expect(texts()).toEqual(["Status", "Points", "Due"]);
      expect(root.querySelector(".culmen-filter-bar__clear")).toBe(null);
      expect(document.activeElement).toBe(trigger(0));
    });
  });
}
