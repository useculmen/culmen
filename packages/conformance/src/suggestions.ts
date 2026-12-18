import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/suggestions";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export interface SuggestionsContract extends SpecProps<typeof spec> {
  "aria-label": string;
  class?: string;
  onSelect?: (suggestion: string) => void;
}

export type Render = (props: SuggestionsContract, container: HTMLElement) => () => void;

export const suggestionsFixture = ["Summarize this thread", "Draft a reply"];

const rows = (items: HTMLElement[]) =>
  new Set(items.map((item) => item.getBoundingClientRect().top)).size;

const host = () => {
  const element = document.createElement("main");
  element.style.cssText =
    "inline-size: 14rem; padding: 1rem; background: var(--culmen-color-bg-canvas)";
  document.body.append(element);
  return element;
};

export function describeSuggestions(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (overrides: Partial<SuggestionsContract> = {}) => {
    const element = host();
    disposers.push(render({ "aria-label": "Suggested prompts", ...overrides }, element));
    const root = element.querySelector<HTMLElement>(".culmen-suggestions")!;
    const items = [...root.querySelectorAll<HTMLButtonElement>(".culmen-suggestions__item")];
    return { root, items };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const cases = propCases(spec);

  describe.each(["light", "dark"])("Suggestions in %s mode", (mode) => {
    test.each(cases.map((props) => [JSON.stringify(props), props] as const))(
      "%s passes axe",
      async (_, props) => {
        document.body.dataset.mode = mode;
        mount(props);
        const { violations } = await axe.run(document.body);
        expect(violations.map((violation) => violation.id)).toEqual([]);
      },
    );
  });

  describe("Suggestions spec conformance", () => {
    test.each(cases.map((props) => [JSON.stringify(props), props] as const))(
      "renders the markup in the spec with %s",
      (_, props) => {
        const { root } = mount(props);
        const expected = document.createElement("div");
        disposers.push(
          renderMarkup(spec)({ "aria-label": "Suggested prompts", ...props }, expected),
        );
        expect(structure(root)).toEqual(structure(expected.firstElementChild!));
      },
    );

    test("is a named group of buttons", () => {
      const { root, items } = mount();
      expect(root.getAttribute("role")).toBe("group");
      expect(root.getAttribute("aria-label")).toBe("Suggested prompts");
      expect(items.map((item) => item.textContent)).toEqual(suggestionsFixture);
      expect(root.dataset.layout).toBe(spec.props.layout.default);
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount().root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the root", () => {
      const { root } = mount({ class: "app-suggestions" });
      expect(root.classList.contains("culmen-suggestions")).toBe(true);
      expect(root.classList.contains("app-suggestions")).toBe(true);
    });

    test("wraps by default and keeps one scrolling row with the scroll layout", () => {
      const wrapped = mount({ layout: "wrap" });
      const scrolled = mount({ layout: "scroll" });
      expect(rows(wrapped.items)).toBe(2);
      expect(rows(scrolled.items)).toBe(1);
      expect(getComputedStyle(scrolled.root).overflowX).toBe("auto");
    });

    test("meets the 24 by 24 CSS pixel target size on every suggestion", () => {
      for (const item of mount().items) {
        const { width, height } = item.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });
  });

  describe.runIf(scripted)("Suggestions behavior", () => {
    test("sends the suggestion that is clicked or pressed with Enter", async () => {
      const onSelect = vi.fn();
      const { items } = mount({ onSelect });
      await userEvent.click(items[1]!);
      items[0]!.focus();
      await userEvent.keyboard("{Enter}");
      expect(onSelect.mock.calls).toEqual([["Draft a reply"], ["Summarize this thread"]]);
    });
  });

  describe("Suggestions in forced colors", () => {
    test.runIf(server.browser === "chromium")("keeps every suggestion outlined", async () => {
      await commands.emulateForcedColors(true);
      try {
        for (const item of mount().items)
          expect(getComputedStyle(item).borderTopStyle).toBe("solid");
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });
}
