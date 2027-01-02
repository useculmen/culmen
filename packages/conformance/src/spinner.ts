import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/spinner";
import { loaderDelay, propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";
import { commands, server } from "vitest/browser";

export interface SpinnerContract extends SpecProps<typeof spec> {
  class?: string;
  label: string;
}

export type Render = (props: SpinnerContract, container: HTMLElement) => () => void;

export function describeSpinner(render: Render) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: Partial<SpinnerContract> = {}) => {
    const host = document.createElement("main");
    host.style.background = "var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ label: "Loading results", ...props }, host));
    return host.querySelector<HTMLElement>(".culmen-spinner")!;
  };

  const cases = [{}, ...propCases(spec)].map(
    (props) => [JSON.stringify(props), { ...props, label: "Loading results" }] as const,
  );

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("Spinner in %s mode", (mode) => {
    test.each(cases)("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      mount(props);
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("Spinner spec conformance", () => {
    test.each(cases)("renders the markup in the spec with %s", (_, props) => {
      const rendered = mount(props);
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)(props, expected));
      expect(structure(rendered)).toEqual(structure(expected.firstElementChild!));
    });

    test("is a status named by its label", () => {
      const root = mount();
      expect(root.getAttribute("role")).toBe("status");
      expect(root.textContent).toBe("Loading results");
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe("Spinner layout", () => {
    test("turns while shown", () => {
      expect(getComputedStyle(mount()).animationName).toContain("culmen-spinner-spin");
    });

    test("stays invisible until a wait is long enough to notice", async () => {
      const root = mount();
      expect(getComputedStyle(root).opacity).toBe("0");
      expect(getComputedStyle(root).animationDelay).toBe(`0s, ${loaderDelay / 1000}s`);
      await expect.poll(() => Number(getComputedStyle(root).opacity)).toBeGreaterThan(0);
    });

    test.runIf(server.browser === "chromium")("keeps the gap in forced colors", async () => {
      await commands.emulateForcedColors(true);
      try {
        const { borderInlineStartColor, borderInlineEndColor } = getComputedStyle(mount());
        expect(borderInlineEndColor).not.toBe(borderInlineStartColor);
      } finally {
        await commands.emulateForcedColors(false);
      }
    });

    test("grows with each size and stays round", () => {
      const sizes = spec.props.size.type.map((size) => mount({ size }).getBoundingClientRect());
      for (const { width, height } of sizes) expect(width).toBe(height);
      expect(sizes.map(({ width }) => width)).toEqual(
        sizes.map(({ width }) => width).toSorted((a, b) => a - b),
      );
      expect(new Set(sizes.map(({ width }) => width)).size).toBe(sizes.length);
    });

    test("hides the label visually", () => {
      const label = mount().querySelector(".culmen-spinner__label")!.getBoundingClientRect();
      expect(label.width * label.height).toBeLessThanOrEqual(1);
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-loading" });
      expect(root.classList.contains("culmen-spinner")).toBe(true);
      expect(root.classList.contains("app-loading")).toBe(true);
    });
  });

  describe("Spinner in forced colors", () => {
    test.runIf(server.browser === "chromium")("draws the ring in CanvasText", async () => {
      await commands.emulateForcedColors(true);
      try {
        const ring = getComputedStyle(mount()).borderTopColor;
        const probe = document.createElement("span");
        probe.style.color = "CanvasText";
        document.body.append(probe);
        expect(ring).toBe(getComputedStyle(probe).color);
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });
}
