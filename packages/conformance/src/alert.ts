import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/alert";
import { alertIcons, propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { drawnIcon, renderMarkup, structure } from "./markup.ts";
import { button } from "./overlay.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export const alertFixture = {
  title: "Payment failed",
  description: "Update your card to keep your plan.",
};

export interface AlertContract extends SpecProps<typeof spec> {
  class?: string;
  icon?: "instant" | false;
  actions?: string;
  onClose?: () => void;
}

export type Render = (props: AlertContract, container: HTMLElement) => () => void;

export const renderAlertMarkup: Render = ({ icon, actions, onClose, ...props }, container) => {
  const dispose = renderMarkup(spec)(props, container);
  const root = container.lastElementChild!;
  if (actions) {
    const row = document.createElement("div");
    row.className = "culmen-alert__actions";
    row.append(button(actions));
    root.append(row);
  }
  if (onClose) {
    const close = button("", {
      "aria-label": "Dismiss",
      "data-variant": "ghost",
      "data-size": "sm",
    });
    close.className = "culmen-button culmen-icon-button culmen-alert__close";
    close.addEventListener("click", onClose);
    root.append(close);
  }
  const drawn = root.querySelector(".culmen-alert__icon")!;
  if (icon === false) drawn.remove();
  else {
    if (icon) root.setAttribute("data-own-icon", "");
    drawn
      .querySelector("use")!
      .setAttribute("href", `#${icon ?? alertIcons[props.variant ?? "neutral"].name}`);
  }
  return dispose;
};

const drawn = (root: HTMLElement) => drawnIcon(root.querySelector(".culmen-alert__icon"));

const middle = ({ top, height }: DOMRect) => top + height / 2;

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

  describe("Alert actions", () => {
    test("sit under the text, with the close button beside the title and last in the tab order", async () => {
      const onClose = vi.fn();
      const root = mount({ actions: "Update card", onClose });
      const box = (part: string) =>
        root.querySelector(`.culmen-alert__${part}`)!.getBoundingClientRect();
      expect(box("actions").top).toBeGreaterThanOrEqual(box("description").bottom);
      expect(box("actions").left).toBeCloseTo(box("title").left, 0);
      expect(box("close").left).toBeGreaterThanOrEqual(box("title").right);
      expect(middle(box("close"))).toBeCloseTo(middle(box("title")), 0);
      await userEvent.keyboard("{Tab}");
      expect(document.activeElement).toHaveAccessibleName("Update card");
      await userEvent.keyboard("{Tab}");
      expect(document.activeElement).toHaveAccessibleName("Dismiss");
      await userEvent.keyboard("{Enter}");
      expect(onClose).toHaveBeenCalledOnce();
    });
  });

  describe("Alert layout", () => {
    test("gives every variant its own background and edge", () => {
      const styles = spec.props.variant.type.map((variant) => getComputedStyle(mount({ variant })));
      expect(new Set(styles.map((style) => style.backgroundColor)).size).toBe(styles.length);
      expect(new Set(styles.map((style) => style.borderLeftColor)).size).toBe(styles.length);
    });

    test("draws the same edge on every side", () => {
      const style = getComputedStyle(mount({ variant: "danger" }));
      expect(style.borderLeftWidth).toBe(style.borderTopWidth);
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-billing" });
      expect(root.classList.contains("culmen-alert")).toBe(true);
      expect(root.classList.contains("app-billing")).toBe(true);
    });
  });

  describe("Alert in forced colors", () => {
    test.runIf(server.browser === "chromium")(
      "keeps its border, and an icon that shows on its own shape",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const root = mount({ variant: "warning" });
          expect(getComputedStyle(root).borderTopStyle).toBe("solid");
          const icon = getComputedStyle(root.querySelector(".culmen-alert__icon")!);
          expect(icon.getPropertyValue("--culmen-icon-peak")).toBe("Canvas");
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });
}
