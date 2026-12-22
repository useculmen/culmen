import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/icon";
import { propCases, type SpecProps } from "@culmen/core";
import type { IconName } from "@culmen/icons";
import iconSprite from "@culmen/icons/sprite.svg?url";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

export { iconSprite };

export interface IconContract extends SpecProps<typeof spec> {
  class?: string;
  icon: IconName;
  label?: string;
}

export type Render = (props: IconContract, container: HTMLElement) => () => void;

export const renderIconMarkup: Render = ({ icon, label, ...props }, container) => {
  const dispose = renderMarkup(spec)({ ...props, href: `${iconSprite}#${icon}` }, container);
  const root = container.querySelector(".culmen-icon")!;
  if (label !== undefined) {
    root.removeAttribute("aria-hidden");
    root.setAttribute("role", "img");
    root.setAttribute("aria-label", label);
  }
  return dispose;
};

export function describeIcon(render: Render) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: Partial<IconContract> = {}, host = document.createElement("main")) => {
    host.style.background = "var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ icon: "close", ...props }, host));
    return host.lastElementChild as SVGSVGElement;
  };

  const cases = [{}, ...propCases(spec)].flatMap((props) => [
    [JSON.stringify(props), { icon: "search" as const, ...props }] as const,
    [
      JSON.stringify({ ...props, label: "Search" }),
      { icon: "search" as const, ...props, label: "Search" },
    ] as const,
  ]);

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("Icon in %s mode", (mode) => {
    test.each(cases)("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      mount(props);
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("Icon spec conformance", () => {
    test.each(cases)("renders the markup in the spec with %s", (_, props) => {
      const rendered = mount(props);
      const expected = document.createElement("div");
      disposers.push(renderIconMarkup(props, expected));
      expect(structure(rendered)).toEqual(structure(expected.firstElementChild!));
    });

    test("draws its name from the sprite", () => {
      expect(mount({ icon: "send" }).querySelector("use")!.getAttribute("href")).toBe(
        `${iconSprite}#send`,
      );
    });

    test("is hidden from assistive technology without a label", () => {
      const root = mount();
      expect(root.getAttribute("aria-hidden")).toBe("true");
      expect(root.hasAttribute("role")).toBe(false);
    });

    test("is an image named by its label", () => {
      const root = mount({ label: "Close" });
      expect(root.getAttribute("role")).toBe("img");
      expect(root.getAttribute("aria-label")).toBe("Close");
      expect(root.hasAttribute("aria-hidden")).toBe(false);
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe("Icon layout", () => {
    test("grows with each size, follows the text size and thins its stroke", () => {
      const host = document.createElement("main");
      host.style.fontSize = "20px";
      const icons = spec.props.size.type.map((size) => mount({ size }, host));
      const widths = icons.map((icon) => icon.getBoundingClientRect().width);
      const heights = icons.map((icon) => icon.getBoundingClientRect().height);
      const strokes = icons.map((icon) => parseFloat(getComputedStyle(icon).strokeWidth));
      expect(widths).toEqual([20, 25, 30]);
      expect(heights).toEqual(widths);
      expect(strokes).toEqual(strokes.toSorted((a, b) => b - a));
      expect(new Set(strokes).size).toBe(strokes.length);
    });

    test("takes its color from the text", () => {
      const host = document.createElement("main");
      host.style.color = "rgb(0, 128, 0)";
      expect(getComputedStyle(mount({}, host)).stroke).toBe("rgb(0, 128, 0)");
    });

    test("fills its body only in two tones", () => {
      const plain = getComputedStyle(mount());
      const toned = getComputedStyle(mount({ twoTone: true }));
      expect(plain.getPropertyValue("--culmen-icon-body")).toBe("none");
      expect(toned.getPropertyValue("--culmen-icon-body")).not.toBe("none");
    });

    test.each([
      ["dialog", "none"],
      ["toolbar", "none"],
      ["button", "culmen-icon-play"],
      ["menuitem", "culmen-icon-play"],
    ])("hovering the text beside it in a %s", async (role, motion) => {
      const host = document.createElement("div");
      host.setAttribute("role", role);
      const text = document.createElement("p");
      text.textContent = "Text";
      host.append(text);
      const root = mount({ animated: true }, host);
      await userEvent.hover(text);
      expect(getComputedStyle(root).animationName).toBe(motion);
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-icon" });
      expect(root.classList.contains("culmen-icon")).toBe(true);
      expect(root.classList.contains("app-icon")).toBe(true);
    });
  });
}
