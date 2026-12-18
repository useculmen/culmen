import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/separator";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure, type Structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";
import { commands, server } from "vitest/browser";

export interface SeparatorContract extends SpecProps<typeof spec> {
  class?: string;
  decorative?: boolean;
}

export type Render = (props: SeparatorContract, container: HTMLElement) => () => void;

const kept = new Set(["class", "role", "aria-orientation", "data-orientation"]);

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(([name]) => kept.has(name)),
  ),
});

export function describeSeparator(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: SeparatorContract = {}) => {
    const host = document.createElement("main");
    host.style.cssText =
      "display: flex; gap: 1rem; inline-size: 12rem; block-size: 3rem; background: var(--culmen-color-bg-canvas)";
    host.style.flexDirection = props.orientation === "vertical" ? "row" : "column";
    document.body.append(host);
    disposers.push(render(props, host));
    return host.querySelector<HTMLElement>(".culmen-separator")!;
  };

  const cases = [{}, ...propCases(spec)].map((props) => [JSON.stringify(props), props] as const);

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("Separator in %s mode", (mode) => {
    test.each(cases)("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      mount(props);
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("Separator spec conformance", () => {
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

  describe.runIf(scripted)("Separator behavior", () => {
    test("leaves the accessibility tree when decorative", () => {
      const root = mount({ decorative: true });
      expect(root.getAttribute("role")).toBe("none");
      expect(root.hasAttribute("aria-orientation")).toBe(false);
    });
  });

  describe("Separator layout", () => {
    test("spans the width as a one-pixel rule when horizontal", () => {
      const { width, height } = mount().getBoundingClientRect();
      expect(width).toBeGreaterThan(100);
      expect(height).toBe(1);
    });

    test("spans the height as a one-pixel rule when vertical", () => {
      const { width, height } = mount({ orientation: "vertical" }).getBoundingClientRect();
      expect(width).toBe(1);
      expect(height).toBeGreaterThan(40);
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-rule" });
      expect(root.classList.contains("culmen-separator")).toBe(true);
      expect(root.classList.contains("app-rule")).toBe(true);
    });
  });

  describe("Separator in forced colors", () => {
    test.runIf(server.browser === "chromium")("stays visible as a solid border", async () => {
      await commands.emulateForcedColors(true);
      try {
        const style = getComputedStyle(mount());
        expect(style.borderTopStyle).toBe("solid");
        expect(style.borderTopWidth).toBe("1px");
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });
}
