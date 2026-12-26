import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/meter";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { forcedColorsIn } from "./forced-colors.ts";
import { renderMarkup, structure, type Structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";
import { commands, server } from "vitest/browser";

export const meterFixture = { label: "Context window", value: 72 };

export interface MeterContract extends SpecProps<typeof spec> {
  class?: string;
  value: number;
  max?: number;
  format?: Intl.NumberFormatOptions;
}

export type Render = (props: MeterContract, container: HTMLElement) => () => void;

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(([name]) => name !== "style" && name !== "data-slot"),
  ),
  children: node.children.map(contract),
});

const part = (root: HTMLElement, name: string) =>
  root.querySelector<HTMLElement>(`.culmen-meter__${name}`)!;

export function describeMeter(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: Partial<MeterContract> = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 20rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ value: meterFixture.value, ...props }, host));
    return host.querySelector<HTMLElement>(".culmen-meter")!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const cases = [{}, ...propCases(spec)].map((props) => [JSON.stringify(props), props] as const);

  describe.each(["light", "dark"])("Meter in %s mode", (mode) => {
    test.each(cases)("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      mount(props);
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("Meter spec conformance", () => {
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

    test("forwards class to the root", () => {
      const root = mount({ class: "app-quota" });
      expect(root.classList.contains("culmen-meter")).toBe(true);
      expect(root.classList.contains("app-quota")).toBe(true);
    });
  });

  describe("Meter layout", () => {
    test("fills the track in proportion to the value", () => {
      const root = mount();
      const ratio =
        part(root, "indicator").getBoundingClientRect().width /
        part(root, "track").getBoundingClientRect().width;
      expect(ratio).toBeCloseTo(meterFixture.value / 100, 2);
    });

    test("gives every tone its own fill", () => {
      const fills = spec.props.tone.type.map(
        (tone) => getComputedStyle(part(mount({ tone }), "indicator")).backgroundColor,
      );
      expect(new Set(fills).size).toBe(fills.length);
    });

    test("fills the arc in proportion to the value, with the value in its center", () => {
      const root = mount({ shape: "arc" });
      const track = part(root, "track");
      const { width, height, left, top } = track.getBoundingClientRect();
      expect(width).toBe(height);
      const fill = getComputedStyle(track).getPropertyValue("--culmen-meter-fill");
      expect(Number.parseFloat(fill)).toBe(meterFixture.value);
      const value = part(root, "value").getBoundingClientRect();
      expect(value.left + value.width / 2).toBeCloseTo(left + width / 2, 0);
      expect(value.top + value.height / 2).toBeCloseTo(top + height / 2, 0);
      const label = part(root, "label").getBoundingClientRect();
      expect(label.top).toBeGreaterThan(top + height * 0.85);
      expect(label.top).toBeLessThan(top + height);
    });

    test("gives the arc the fill of its tone", () => {
      const fills = spec.props.tone.type.map(
        (tone) => getComputedStyle(part(mount({ tone, shape: "arc" }), "track")).backgroundImage,
      );
      expect(new Set(fills).size).toBe(fills.length);
    });
  });

  describe("Meter in forced colors", () => {
    test.runIf(server.browser === "chromium")(
      "outlines the arc and fills it in Highlight",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const track = part(mount({ shape: "arc" }), "track");
          expect(forcedColorsIn(getComputedStyle(track).backgroundImage)).toEqual([
            "CanvasText",
            "Highlight",
          ]);
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });

  describe.runIf(scripted)("Meter behavior", () => {
    test("keeps a long value inside the arc and above the track", () => {
      const root = mount({
        shape: "arc",
        value: 12345,
        max: 50000,
        format: { style: "unit", unit: "megabyte" },
      });
      const value = part(root, "value");
      expect(value.textContent).toBe("12,345 MB");
      const { left, top, width, height } = value.getBoundingClientRect();
      expect(width).toBeLessThanOrEqual(part(root, "track").getBoundingClientRect().width);
      for (const at of [0.3, 0.5, 0.7])
        expect(document.elementFromPoint(left + width * at, top + height / 2)).toBe(value);
    });

    test("reports the value to assistive technology within its range", () => {
      const root = mount({ value: 250 });
      expect(root.getAttribute("role")).toBe("meter");
      expect(root.getAttribute("aria-valuenow")).toBe("100");
    });
  });
}
