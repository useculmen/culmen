import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/alert";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";
import { commands, server } from "vitest/browser";

export const alertFixture = {
  title: "Payment failed",
  description: "Update your card to keep your plan.",
};

export interface AlertContract extends SpecProps<typeof spec> {
  class?: string;
}

export type Render = (props: AlertContract, container: HTMLElement) => () => void;

export function describeAlert(render: Render) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: AlertContract = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 22rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render(props, host));
    return host.querySelector<HTMLElement>(".culmen-alert")!;
  };

  const cases = [{}, ...propCases(spec)].map((props) => [JSON.stringify(props), props] as const);

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("Alert in %s mode", (mode) => {
    test.each(cases)("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      mount(props);
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("Alert spec conformance", () => {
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

  describe("Alert layout", () => {
    test("gives every variant its own background and edge", () => {
      const styles = spec.props.variant.type.map((variant) => getComputedStyle(mount({ variant })));
      expect(new Set(styles.map((style) => style.backgroundColor)).size).toBe(styles.length);
      expect(new Set(styles.map((style) => style.borderLeftColor)).size).toBe(styles.length);
    });

    test("marks its leading edge thicker than the other sides", () => {
      const style = getComputedStyle(mount({ variant: "danger" }));
      expect(parseFloat(style.borderLeftWidth)).toBeGreaterThan(parseFloat(style.borderTopWidth));
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-billing" });
      expect(root.classList.contains("culmen-alert")).toBe(true);
      expect(root.classList.contains("app-billing")).toBe(true);
    });
  });

  describe("Alert in forced colors", () => {
    test.runIf(server.browser === "chromium")(
      "keeps its border and thick leading edge",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const style = getComputedStyle(mount({ variant: "warning" }));
          expect(style.borderTopStyle).toBe("solid");
          expect(parseFloat(style.borderLeftWidth)).toBeGreaterThan(
            parseFloat(style.borderTopWidth),
          );
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });
}
