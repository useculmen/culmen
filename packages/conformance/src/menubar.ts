import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/menubar";
import axe from "axe-core";
import { renderMarkup, structure, type Structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

export const menubarFixture = {
  label: "App",
  menus: [
    { label: "File", items: ["New", "Open"] },
    { label: "Edit", items: ["Undo", "Redo"] },
    { label: "View", items: ["Zoom in", "Zoom out"] },
  ],
} as const;

export interface MenubarContract {
  class?: string;
}

export type Render = (props: MenubarContract, container: HTMLElement) => () => void;

const kept = new Set(["class", "type", "role", "tabindex"]);

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(
      ([name]) => kept.has(name) || (name.startsWith("aria-") && name !== "aria-controls"),
    ),
  ),
  children: node.children.map(contract),
});

const triggers = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLButtonElement>(".culmen-menubar__trigger"),
];
const openMenu = () => document.querySelector<HTMLElement>('[role="menu"]');

export function describeMenubar(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: MenubarContract = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 24rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render(props, host));
    return host.querySelector<HTMLElement>(".culmen-menubar")!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("Menubar in %s mode", (mode) => {
    test("passes axe", async () => {
      document.body.dataset.mode = mode;
      mount();
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("Menubar spec conformance", () => {
    test("renders the markup in the spec", () => {
      const rendered = mount();
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({}, expected));
      expect(contract(structure(rendered))).toEqual(
        contract(structure(expected.firstElementChild!)),
      );
    });

    test("has one tab stop", () => {
      const stops = triggers(mount()).filter((trigger) => trigger.tabIndex === 0);
      expect(stops).toHaveLength(1);
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe("Menubar layout", () => {
    test("meets the 24 by 24 CSS pixel target size", () => {
      for (const trigger of triggers(mount())) {
        const { width, height } = trigger.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-menus" });
      expect(root.classList.contains("culmen-menubar")).toBe(true);
      expect(root.classList.contains("app-menus")).toBe(true);
    });
  });

  describe.runIf(scripted)("Menubar behavior", () => {
    test("moves between open menus with the arrow keys", async () => {
      const root = mount();
      await userEvent.click(triggers(root)[0]!);
      await expect.poll(openMenu).not.toBeNull();
      expect(openMenu()!.textContent).toContain(menubarFixture.menus[0].items[0]);
      await userEvent.keyboard("{ArrowRight}");
      await expect.poll(() => openMenu()?.textContent).toContain(menubarFixture.menus[1].items[0]);
      expect(triggers(root)[1]!.getAttribute("aria-expanded")).toBe("true");
      await userEvent.keyboard("{Escape}");
      await expect.poll(openMenu).toBeNull();
      expect(document.activeElement).toBe(triggers(root)[1]);
    });
  });
}
