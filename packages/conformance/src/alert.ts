import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/alert";
import { alertIcons, propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { drawnIcon, renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";
import { commands, server } from "vitest/browser";

export const alertFixture = {
  title: "Payment failed",
  description: "Update your card to keep your plan.",
};

export interface AlertContract extends SpecProps<typeof spec> {
  class?: string;
  icon?: "instant" | false;
}

export type Render = (props: AlertContract, container: HTMLElement) => () => void;

export const renderAlertMarkup: Render = ({ icon, ...props }, container) => {
  const dispose = renderMarkup(spec)(props, container);
  const drawn = container.lastElementChild!.querySelector(".culmen-alert__icon")!;
  if (icon === false) drawn.remove();
  else
    drawn
      .querySelector("use")!
      .setAttribute("href", `#${icon ?? alertIcons[props.variant ?? "neutral"].name}`);
  return dispose;
};

const drawn = (root: HTMLElement) => drawnIcon(root.querySelector(".culmen-alert__icon"));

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
      disposers.push(renderAlertMarkup(props, expected));
      expect(structure(rendered)).toEqual(structure(expected.firstElementChild!));
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe("Alert icon", () => {
    test.each(spec.props.variant.type)("leads the %s variant with its status icon", (variant) => {
      const root = mount({ variant });
      expect(drawn(root)).toBe(alertIcons[variant].name);
      expect(root.querySelector(".culmen-alert__icon")).toHaveAttribute("aria-hidden", "true");
    });

    test("draws the icon an app names", async () => {
      const root = mount({ icon: "instant" });
      await expect.poll(() => drawn(root)).toBe("instant");
    });

    test("draws none when turned off, and keeps its text at the leading edge", () => {
      const root = mount({ icon: false });
      expect(root.querySelector("svg")).toBeNull();
      const title = root.querySelector(".culmen-alert__title")!.getBoundingClientRect();
      const style = getComputedStyle(root);
      expect(title.left - root.getBoundingClientRect().left).toBeCloseTo(
        parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft),
        0,
      );
    });

    test("sets the icon beside the title, with the description under the title", () => {
      const root = mount();
      const box = (part: string) =>
        root.querySelector(`.culmen-alert__${part}`)!.getBoundingClientRect();
      expect(box("icon").right).toBeLessThan(box("title").left);
      expect(box("icon").top + box("icon").height / 2).toBeCloseTo(
        box("title").top + box("title").height / 2,
        0,
      );
      expect(box("description").left).toBeCloseTo(box("title").left, 0);
      expect(box("description").top).toBeGreaterThanOrEqual(box("title").bottom);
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
