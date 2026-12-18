import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/badge";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";
import { commands, server } from "vitest/browser";

export interface BadgeContract extends SpecProps<typeof spec> {
  class?: string;
  children: string;
}

export type Render = (props: BadgeContract, container: HTMLElement) => () => void;

export function describeBadge(render: Render) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: Partial<BadgeContract> = {}) => {
    const host = document.createElement("main");
    host.style.background = "var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ children: "Paid", ...props }, host));
    return host.querySelector<HTMLElement>(".culmen-badge")!;
  };

  const cases = [{}, ...propCases(spec)].map(
    (props) => [JSON.stringify(props), { ...props, children: "Paid" }] as const,
  );

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("Badge in %s mode", (mode) => {
    test.each(cases)("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      mount(props);
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("Badge spec conformance", () => {
    test.each(cases)("renders the markup in the spec with %s", (_, props) => {
      const rendered = mount(props);
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)(props, expected));
      expect(structure(rendered)).toEqual(structure(expected.firstElementChild!));
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe("Badge layout", () => {
    test("gives every variant its own background", () => {
      const backgrounds = spec.props.variant.type.map(
        (variant) => getComputedStyle(mount({ variant })).backgroundColor,
      );
      expect(new Set(backgrounds).size).toBe(backgrounds.length);
    });

    test("sits inline beside text", () => {
      expect(getComputedStyle(mount()).display).toBe("inline-flex");
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-status" });
      expect(root.classList.contains("culmen-badge")).toBe(true);
      expect(root.classList.contains("app-status")).toBe(true);
    });
  });

  describe("Badge in forced colors", () => {
    test.runIf(server.browser === "chromium")("keeps a visible border", async () => {
      await commands.emulateForcedColors(true);
      try {
        const style = getComputedStyle(mount({ variant: "danger" }));
        expect(style.borderTopStyle).toBe("solid");
        expect(style.borderTopWidth).toBe("1px");
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });
}
