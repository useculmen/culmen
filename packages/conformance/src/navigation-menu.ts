import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/navigation-menu";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure, type Structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export const navigationMenuFixture = {
  label: "Site",
  section: {
    value: "products",
    label: "Products",
    links: [
      { label: "Analytics", href: "/analytics", description: "See how people use your app." },
      { label: "Automation", href: "/automation", description: "Run work on a schedule." },
    ],
  },
  links: [
    { label: "Docs", href: "/docs", current: true },
    { label: "Pricing", href: "/pricing", current: false },
  ],
} as const;

export interface NavigationMenuContract extends SpecProps<typeof spec> {
  class?: string;
}

export type Render = (props: NavigationMenuContract, container: HTMLElement) => () => void;

const kept = new Set(["class", "href", "type", "tabindex", "hidden", "data-current"]);

const contract = (node: Structure, root = true): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(
      ([name]) =>
        kept.has(name) || name.startsWith("aria-") || (root && name === "data-orientation"),
    ),
  ),
  children: node.children.map((child) => contract(child, false)),
});

const trigger = (root: HTMLElement) =>
  root.querySelector<HTMLButtonElement>(".culmen-navigation-menu__trigger")!;
const topLevel = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLElement>(
    ".culmen-navigation-menu__list > li > :is(.culmen-navigation-menu__trigger, .culmen-navigation-menu__link)",
  ),
];
const panel = () => document.querySelector<HTMLElement>(".culmen-navigation-menu__content");

export function describeNavigationMenu(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: NavigationMenuContract = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 30rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render(props, host));
    return host.querySelector<HTMLElement>(".culmen-navigation-menu")!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("NavigationMenu in %s mode", (mode) => {
    test.each(propCases(spec).map((props) => [JSON.stringify(props), props] as const))(
      "%s passes axe",
      async (_, props) => {
        document.body.dataset.mode = mode;
        mount(props);
        const { violations } = await axe.run(document.body);
        expect(violations.map((violation) => violation.id)).toEqual([]);
      },
    );
  });

  describe("NavigationMenu spec conformance", () => {
    test.each(propCases(spec).map((props) => [JSON.stringify(props), props] as const))(
      "renders the markup in the spec with %s",
      (_, props) => {
        const rendered = mount(props);
        const expected = document.createElement("div");
        disposers.push(renderMarkup(spec)(props, expected));
        expect(contract(structure(rendered))).toEqual(
          contract(structure(expected.firstElementChild!)),
        );
      },
    );

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe("NavigationMenu layout", () => {
    test("meets the 24 by 24 CSS pixel target size", () => {
      for (const target of topLevel(mount())) {
        const { width, height } = target.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });

    test("colors the current link apart from the others", () => {
      const [, current, other] = topLevel(mount()).map((target) => getComputedStyle(target));
      expect(current!.color).not.toBe(other!.color);
    });

    test("stacks items when vertical", () => {
      const [first, second] = topLevel(mount({ orientation: "vertical" })).map((target) =>
        target.getBoundingClientRect(),
      );
      expect(second!.top).toBeGreaterThanOrEqual(first!.bottom);
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-site-nav" });
      expect(root.classList.contains("culmen-navigation-menu")).toBe(true);
      expect(root.classList.contains("app-site-nav")).toBe(true);
    });
  });

  test("wraps onto another line when the screen is too narrow", () => {
    const root = mount();
    root.parentElement!.style.inlineSize = "10rem";
    const { right } = root.getBoundingClientRect();
    for (const control of topLevel(root))
      expect(control.getBoundingClientRect().right).toBeLessThanOrEqual(right);
  });

  describe.runIf(scripted)("NavigationMenu behavior", () => {
    test("opens a panel of links from its trigger and closes it with Escape", async () => {
      const root = mount();
      await userEvent.click(trigger(root));
      await expect.poll(panel).not.toBeNull();
      expect(trigger(root).getAttribute("aria-expanded")).toBe("true");
      expect(trigger(root).getAttribute("aria-controls")).toBe(panel()!.id);
      expect(panel()!.textContent).toContain(navigationMenuFixture.section.links[0].description);
      trigger(root).focus();
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => trigger(root).getAttribute("aria-expanded")).toBe("false");
      expect(document.activeElement).toBe(trigger(root));
    });
  });

  describe("NavigationMenu in forced colors", () => {
    test.runIf(server.browser === "chromium")("underlines the current link", async () => {
      await commands.emulateForcedColors(true);
      try {
        const [, current] = topLevel(mount());
        expect(getComputedStyle(current!).textDecorationLine).toBe("underline");
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });
}
