import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/skeleton";
import { loaderDelay, propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";
import { commands, server } from "vitest/browser";

export interface SkeletonContract extends SpecProps<typeof spec> {
  class?: string;
}

export type Render = (props: SkeletonContract, container: HTMLElement) => () => void;

export function describeSkeleton(render: Render) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: SkeletonContract = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 16rem; background: var(--culmen-color-bg-canvas)";
    host.setAttribute("aria-busy", "true");
    document.body.append(host);
    disposers.push(render(props, host));
    return host.querySelector<HTMLElement>(".culmen-skeleton")!;
  };

  const cases = [{}, ...propCases(spec)].map((props) => [JSON.stringify(props), props] as const);

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("Skeleton in %s mode", (mode) => {
    test.each(cases)("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      mount(props);
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("Skeleton spec conformance", () => {
    test.each(cases)("renders the markup in the spec with %s", (_, props) => {
      const rendered = mount(props);
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)(props, expected));
      expect(structure(rendered)).toEqual(structure(expected.firstElementChild!));
    });

    test("stays hidden from assistive technology", () => {
      expect(mount().getAttribute("aria-hidden")).toBe("true");
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe("Skeleton layout", () => {
    test("pulses while shown", () => {
      expect(getComputedStyle(mount()).animationName).toContain("culmen-skeleton-pulse");
    });

    test("stays invisible until a wait is long enough to notice", async () => {
      const root = mount();
      expect(getComputedStyle(root).opacity).toBe("0");
      expect(getComputedStyle(root).animationDelay).toBe(`0s, ${loaderDelay / 1000}s`);
      await expect.poll(() => Number(getComputedStyle(root).opacity)).toBeGreaterThan(0);
    });

    test("draws a circle as wide as it is tall", () => {
      const { width, height } = mount({ shape: "circle" }).getBoundingClientRect();
      expect(width).toBeGreaterThan(0);
      expect(height).toBe(width);
    });

    test("draws text one line of type tall", () => {
      const root = mount({ shape: "text" });
      expect(root.getBoundingClientRect().height).toBe(parseFloat(getComputedStyle(root).fontSize));
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-avatar" });
      expect(root.classList.contains("culmen-skeleton")).toBe(true);
      expect(root.classList.contains("app-avatar")).toBe(true);
    });
  });

  describe("Skeleton in forced colors", () => {
    test.runIf(server.browser === "chromium")("stays visible in GrayText", async () => {
      await commands.emulateForcedColors(true);
      try {
        const background = getComputedStyle(mount()).backgroundColor;
        const probe = document.createElement("span");
        probe.style.color = "GrayText";
        document.body.append(probe);
        expect(background).toBe(getComputedStyle(probe).color);
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });
}
