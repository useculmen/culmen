import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/meter";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure, type Structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";

export const meterFixture = { label: "Context window", value: 72 };

export interface MeterContract extends SpecProps<typeof spec> {
  class?: string;
  value: number;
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
  });

  describe.runIf(scripted)("Meter behavior", () => {
    test("reports the value to assistive technology within its range", () => {
      const root = mount({ value: 250 });
      expect(root.getAttribute("role")).toBe("meter");
      expect(root.getAttribute("aria-valuenow")).toBe("100");
    });
  });
}
