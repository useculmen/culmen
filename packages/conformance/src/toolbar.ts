import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/toolbar";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure, type Structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export const toolbarFixture = {
  label: "Formatting",
  group: "Style",
  buttons: [
    { label: "Bold", pressed: false },
    { label: "Italic", pressed: true },
  ],
  link: { label: "Help", href: "/help" },
} as const;

export interface ToolbarContract extends SpecProps<typeof spec> {
  class?: string;
}

export type Render = (props: ToolbarContract, container: HTMLElement) => () => void;

const kept = new Set(["class", "type", "role", "href", "data-variant", "data-size"]);

const contract = (node: Structure, root = true): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(
      ([name]) =>
        kept.has(name) ||
        (name.startsWith("aria-") && (root || name !== "aria-orientation")) ||
        (root && name === "data-orientation"),
    ),
  ),
  children: node.children.map((child) => contract(child, false)),
});

const controls = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>("button, a")];

export function describeToolbar(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: ToolbarContract = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 24rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render(props, host));
    return host.querySelector<HTMLElement>(".culmen-toolbar")!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("Toolbar in %s mode", (mode) => {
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

  describe("Toolbar spec conformance", () => {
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

    test("has one tab stop", () => {
      expect(controls(mount()).filter((control) => control.tabIndex === 0)).toHaveLength(1);
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe("Toolbar layout", () => {
    test("meets the 24 by 24 CSS pixel target size", () => {
      for (const control of controls(mount())) {
        const { width, height } = control.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });

    test("fills a pressed button and no other", () => {
      const [plain, pressed] = controls(mount()).map((control) => getComputedStyle(control));
      expect(pressed!.backgroundColor).not.toBe(plain!.backgroundColor);
    });

    test("draws the separator across the toolbar", () => {
      for (const orientation of spec.props.orientation.type) {
        const separator = mount({ orientation }).querySelector(".culmen-toolbar__separator")!;
        const { width, height } = separator.getBoundingClientRect();
        expect(orientation === "horizontal" ? height : width).toBeGreaterThan(20);
      }
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-format" });
      expect(root.classList.contains("culmen-toolbar")).toBe(true);
      expect(root.classList.contains("app-format")).toBe(true);
    });
  });

  describe.runIf(scripted)("Toolbar behavior", () => {
    test("moves between controls with the arrow keys and Home and End", async () => {
      const root = mount();
      const all = controls(root);
      all[0]!.focus();
      await userEvent.keyboard("{ArrowRight}");
      expect(document.activeElement).toBe(all[1]);
      await userEvent.keyboard("{End}");
      expect(document.activeElement).toBe(all.at(-1));
      await userEvent.keyboard("{Home}");
      expect(document.activeElement).toBe(all[0]);
    });
  });

  describe("Toolbar in forced colors", () => {
    test.runIf(server.browser === "chromium")("outlines a pressed button", async () => {
      await commands.emulateForcedColors(true);
      try {
        const [, pressed] = controls(mount());
        expect(getComputedStyle(pressed!).outlineStyle).toBe("solid");
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });
}
