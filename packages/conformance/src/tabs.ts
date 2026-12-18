import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/tabs";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure, type Structure } from "./markup.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export const tabsFixture = [
  { value: "account", label: "Account", panel: "Manage your profile." },
  { value: "password", label: "Password", panel: "Choose a new password." },
  { value: "billing", label: "Billing", panel: "Update your plan.", disabled: true },
] as const;

export interface TabsContract extends SpecProps<typeof spec> {
  label: string;
  class?: string;
  onValueChange?: (value: string | null) => void;
}

export type Render = (props: TabsContract, container: HTMLElement) => () => void;

const kept = new Set(["class", "role", "type", "id", "tabindex", "data-selected", "data-disabled"]);

const contract = (node: Structure, root = true): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(
      ([name]) =>
        kept.has(name) ||
        (name.startsWith("aria-") && name !== "aria-orientation") ||
        (root && name === "data-orientation"),
    ),
  ),
  children: node.children.map((child) => contract(child, false)),
});

const tabs = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('[role="tab"]')];
const panel = (root: HTMLElement) => root.querySelector('[role="tabpanel"]:not([hidden])');

export function describeTabs(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (overrides: Partial<TabsContract> = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 28rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ label: "Settings", ...overrides }, host));
    return host.querySelector<HTMLElement>(".culmen-tabs")!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("Tabs in %s mode", (mode) => {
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

  describe("Tabs spec conformance", () => {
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

    test("selects the first tab and shows its panel by default", () => {
      const root = mount();
      expect(root.dataset.orientation).toBe(spec.props.orientation.default);
      expect(tabs(root)[0]!.getAttribute("aria-selected")).toBe("true");
      expect(panel(root)!.textContent).toBe(tabsFixture[0].panel);
    });

    test("exposes every documented data attribute", () => {
      const root = mount();
      for (const attribute of spec.dataAttributes)
        expect(root.matches(`[${attribute}]`) || !!root.querySelector(`[${attribute}]`)).toBe(true);
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe.runIf(scripted)("Tabs behavior", () => {
    test("follows the arrow keys and selects on focus by default", async () => {
      const onValueChange = vi.fn();
      const root = mount({ onValueChange });
      tabs(root)[0]!.focus();
      await userEvent.keyboard("{ArrowRight}");
      expect(document.activeElement).toBe(tabs(root)[1]);
      expect(tabs(root)[1]!.getAttribute("aria-selected")).toBe("true");
      expect(panel(root)!.textContent).toBe(tabsFixture[1].panel);
      expect(onValueChange.mock.calls[0]![0]).toBe("password");
    });

    test("moves focus without selecting when activation is manual", async () => {
      const root = mount({ activation: "manual" });
      tabs(root)[0]!.focus();
      await userEvent.keyboard("{ArrowRight}");
      expect(document.activeElement).toBe(tabs(root)[1]);
      expect(tabs(root)[0]!.getAttribute("aria-selected")).toBe("true");
      await userEvent.keyboard("{Enter}");
      expect(tabs(root)[1]!.getAttribute("aria-selected")).toBe("true");
    });

    test("uses the up and down arrows when vertical", async () => {
      const root = mount({ orientation: "vertical" });
      expect(root.querySelector('[role="tablist"]')!.getAttribute("aria-orientation")).toBe(
        "vertical",
      );
      tabs(root)[0]!.focus();
      await userEvent.keyboard("{ArrowDown}");
      expect(document.activeElement).toBe(tabs(root)[1]);
    });

    test("reaches the last tab with End and the first with Home", async () => {
      const root = mount({ activation: "manual" });
      tabs(root)[0]!.focus();
      await userEvent.keyboard("{End}");
      expect(document.activeElement).toBe(tabs(root)[2]);
      await userEvent.keyboard("{Home}");
      expect(document.activeElement).toBe(tabs(root)[0]);
    });

    test("keeps a disabled tab focusable but never selects it", async () => {
      const root = mount();
      await userEvent.click(tabs(root)[2]!, { force: true });
      expect(tabs(root)[2]!.getAttribute("aria-selected")).toBe("false");
      expect(tabs(root)[0]!.getAttribute("aria-selected")).toBe("true");
    });

    test("moves from the selected tab into its panel with Tab", async () => {
      const root = mount();
      tabs(root)[0]!.focus();
      await userEvent.keyboard("{Tab}");
      expect(document.activeElement).toBe(panel(root));
    });
  });

  describe("Tabs layout", () => {
    test("meets the 24 by 24 CSS pixel target size", () => {
      for (const tab of tabs(mount())) {
        const { width, height } = tab.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });

    test("marks the selected tab with an indicator the others lack", () => {
      const [selected, other] = tabs(mount()).map((tab) => getComputedStyle(tab));
      expect(selected!.borderBottomColor).not.toBe(other!.borderBottomColor);
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-settings" });
      expect(root.classList.contains("culmen-tabs")).toBe(true);
      expect(root.classList.contains("app-settings")).toBe(true);
    });
  });

  describe("Tabs in forced colors", () => {
    test.runIf(server.browser === "chromium")(
      "keeps the selected indicator distinct and shows disabled in GrayText",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const all = tabs(mount()).map((tab) => getComputedStyle(tab));
          expect(all[0]!.borderBottomStyle).toBe("solid");
          expect(all[0]!.borderBottomColor).not.toBe(all[1]!.borderBottomColor);
          const probe = document.createElement("span");
          probe.style.color = "GrayText";
          document.body.append(probe);
          expect(all[2]!.color).toBe(getComputedStyle(probe).color);
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });
}
