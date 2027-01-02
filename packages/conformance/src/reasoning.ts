import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/reasoning";
import { propCases, reasoningLabel, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

export interface ReasoningContract extends SpecProps<typeof spec> {
  duration?: number;
  label?: string;
  open?: boolean;
  class?: string;
  title?: string;
  children: string;
}

export type Render = (props: ReasoningContract, container: HTMLElement) => () => void;

export const renderReasoningMarkup: Render = ({ open, duration, ...props }, container) => {
  const dispose = renderMarkup(spec)(
    { label: reasoningLabel(props.streaming ?? false, duration), ...props },
    container,
  );
  if (open) container.querySelector("details")!.open = true;
  return dispose;
};

export function describeReasoning(render: Render) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (overrides: Partial<ReasoningContract>) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 24rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ children: "The person asked for tabs.", ...overrides }, host));
    return host.querySelector("details")!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const cases = [{}, ...propCases(spec)];

  describe.each(["light", "dark"])("Reasoning in %s mode", (mode) => {
    test.each(cases.map((props) => [JSON.stringify(props), props] as const))(
      "%s passes axe while open",
      async (_, props) => {
        document.body.dataset.mode = mode;
        mount({ ...props, duration: 4, open: true });
        const { violations } = await axe.run(document.body);
        expect(violations.map((violation) => violation.id)).toEqual([]);
      },
    );
  });

  describe("Reasoning spec conformance", () => {
    test.each(cases.map((props) => [JSON.stringify(props), props] as const))(
      "renders the markup in the spec with %s",
      (_, props) => {
        const rendered = mount({ ...props, duration: 4 });
        const expected = document.createElement("div");
        disposers.push(
          renderReasoningMarkup(
            { ...props, duration: 4, children: "The person asked for tabs." },
            expected,
          ),
        );
        expect(structure(rendered)).toEqual(structure(expected.firstElementChild!));
      },
    );

    test("renders collapsed and not busy by default", () => {
      const root = mount({});
      expect(root.localName).toBe(spec.parts.root.element);
      expect(root.open).toBe(false);
      expect(root.hasAttribute("aria-busy")).toBe(false);
    });

    test("exposes every documented data attribute", () => {
      const root = mount({ streaming: true });
      for (const attribute of spec.dataAttributes) expect(root.hasAttribute(attribute)).toBe(true);
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount({}));
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe("Reasoning behavior", () => {
    test("says how long the reasoning took once it ends", () => {
      expect(mount({ duration: 12 }).querySelector("summary")!.textContent).toBe(
        "Reasoned for 12 seconds",
      );
    });

    test("marks itself busy while streaming", () => {
      expect(mount({ streaming: true }).getAttribute("aria-busy")).toBe("true");
    });

    test.each(["{Enter}", " "])("toggles with %s", async (key) => {
      const root = mount({ duration: 3 });
      root.querySelector("summary")!.focus();
      await userEvent.keyboard(key);
      expect(root.open).toBe(true);
      await userEvent.keyboard(key);
      expect(root.open).toBe(false);
    });

    test("meets the 24 by 24 CSS pixel target size", () => {
      const { height } = mount({}).querySelector("summary")!.getBoundingClientRect();
      expect(height).toBeGreaterThanOrEqual(24);
    });

    test("forwards class and native attributes to the root", () => {
      const root = mount({ class: "app-reasoning", title: "Model reasoning" });
      expect(root.classList.contains("culmen-reasoning")).toBe(true);
      expect(root.classList.contains("app-reasoning")).toBe(true);
      expect(root.title).toBe("Model reasoning");
    });
  });
}
