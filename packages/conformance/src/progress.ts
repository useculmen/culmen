import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/progress";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { forcedColorsIn } from "./forced-colors.ts";
import { renderMarkup, structure, type Structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";
import { commands, server } from "vitest/browser";

export const progressFixture = { label: "Uploading report", value: 40 };

export interface ProgressContract extends SpecProps<typeof spec> {
  class?: string;
  value?: number | null;
  max?: number;
  format?: Intl.NumberFormatOptions;
}

export type Render = (props: ProgressContract, container: HTMLElement) => () => void;

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(([name]) => name !== "style" && name !== "data-slot"),
  ),
  children: node.children.map(contract),
});

const indicator = (root: HTMLElement) =>
  root.querySelector<HTMLElement>(".culmen-progress__indicator")!;
const fillOf = (root: HTMLElement) =>
  Number.parseFloat(getComputedStyle(track(root)).getPropertyValue("--culmen-progress-fill"));
const track = (root: HTMLElement) => root.querySelector<HTMLElement>(".culmen-progress__track")!;

export function describeProgress(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: ProgressContract = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 20rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render(scripted ? { value: progressFixture.value, ...props } : props, host));
    return host.querySelector<HTMLElement>(".culmen-progress")!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const cases = [{}, ...propCases(spec)].map((props) => [JSON.stringify(props), props] as const);

  describe.each(["light", "dark"])("Progress in %s mode", (mode) => {
    test.each(cases)("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      mount(props);
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("Progress spec conformance", () => {
    test.each(cases)("renders the markup in the spec with %s", (_, props) => {
      const rendered = mount(props);
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)(props, expected));
      expect(contract(structure(rendered))).toEqual(
        contract(structure(expected.firstElementChild!)),
      );
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe("Progress layout", () => {
    test("fills the track in proportion to the value", () => {
      const root = mount();
      const ratio =
        indicator(root).getBoundingClientRect().width / track(root).getBoundingClientRect().width;
      expect(ratio).toBeCloseTo(progressFixture.value / 100, 2);
    });

    test("fills the ring in proportion to the value, with the value in its center", () => {
      const root = mount({ shape: "ring" });
      const { width, height, left, top } = track(root).getBoundingClientRect();
      expect(width).toBe(height);
      expect(fillOf(root)).toBe(progressFixture.value);
      expect(getComputedStyle(track(root)).backgroundImage).toContain("conic-gradient");
      const value = root.querySelector(".culmen-progress__value")!.getBoundingClientRect();
      expect(value.left + value.width / 2).toBeCloseTo(left + width / 2, 0);
      expect(value.top + value.height / 2).toBeCloseTo(top + height / 2, 0);
      const label = root.querySelector(".culmen-progress__label")!.getBoundingClientRect();
      expect(label.top).toBeGreaterThanOrEqual(top + height);
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-upload" });
      expect(root.classList.contains("culmen-progress")).toBe(true);
      expect(root.classList.contains("app-upload")).toBe(true);
    });
  });

  describe.runIf(scripted)("Progress behavior", () => {
    test("marks every part complete at the maximum", () => {
      const root = mount({ value: 100 });
      expect(root.hasAttribute("data-complete")).toBe(true);
      expect(indicator(root).hasAttribute("data-complete")).toBe(true);
    });

    test("keeps a long value inside the hole of the ring and above the track", () => {
      const root = mount({
        shape: "ring",
        value: 12345,
        max: 50000,
        format: { style: "unit", unit: "megabyte" },
      });
      const value = root.querySelector<HTMLElement>(".culmen-progress__value")!;
      expect(value.textContent).toBe("12,345 MB");
      const ring = track(root);
      const thickness = getComputedStyle(root).getPropertyValue("--culmen-progress-thickness");
      const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
      const hole = ring.getBoundingClientRect().width - 2 * Number.parseFloat(thickness) * rem;
      const { left, top, width, height } = value.getBoundingClientRect();
      expect(width).toBeLessThanOrEqual(hole);
      for (const at of [0.1, 0.5, 0.9])
        expect(document.elementFromPoint(left + width * at, top + height / 2)).toBe(value);
    });

    test("drops its value and sweeps while indeterminate", () => {
      const root = mount({ value: null });
      expect(root.hasAttribute("aria-valuenow")).toBe(false);
      expect(root.hasAttribute("data-indeterminate")).toBe(true);
      expect(getComputedStyle(indicator(root)).animationName).toBe("culmen-progress-sweep");
    });

    test.runIf(server.browser === "chromium")(
      "turns the ring while indeterminate, and pulses with reduced motion",
      async () => {
        const root = mount({ value: null, shape: "ring" });
        expect(fillOf(root)).toBe(25);
        expect(getComputedStyle(track(root)).animationName).toBe("culmen-progress-turn");
        await commands.emulateReducedMotion(true);
        try {
          expect(fillOf(root)).toBe(100);
          expect(getComputedStyle(track(root)).animationName).toBe("culmen-progress-pulse");
        } finally {
          await commands.emulateReducedMotion(false);
        }
      },
    );
  });

  describe("Progress in forced colors", () => {
    test.runIf(server.browser === "chromium")(
      "outlines the track and fills in Highlight",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const root = mount();
          const probe = document.createElement("span");
          probe.style.color = "Highlight";
          document.body.append(probe);
          expect(getComputedStyle(indicator(root)).backgroundColor).toBe(
            getComputedStyle(probe).color,
          );
          expect(getComputedStyle(track(root)).borderTopStyle).toBe("solid");
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );

    test.runIf(server.browser === "chromium")(
      "outlines the ring and fills it in Highlight",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const root = mount({ shape: "ring" });
          expect(forcedColorsIn(getComputedStyle(track(root)).backgroundImage)).toEqual([
            "CanvasText",
            "Highlight",
          ]);
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });
}
