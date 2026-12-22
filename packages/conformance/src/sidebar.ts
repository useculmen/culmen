import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/sidebar";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure, type Structure } from "./markup.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export const sidebarFixture = {
  group: "Workspace",
  items: [
    { label: "Inbox", href: "/inbox", current: true, badge: "3" },
    { label: "Projects", href: "/projects", sub: [{ label: "Culmen", href: "/projects/culmen" }] },
  ],
  trigger: "Sidebar",
} as const;

export interface SidebarContract extends SpecProps<typeof spec> {
  class?: string;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export type Render = (props: SidebarContract, container: HTMLElement) => () => void;

const kept = new Set(["class", "id", "role", "href", "type", "data-current", "data-sub"]);

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(
      ([name]) =>
        kept.has(name) ||
        (name.startsWith("data-") && spec.dataAttributes.includes(name as never)) ||
        (name.startsWith("aria-") && name !== "aria-keyshortcuts"),
    ),
  ),
  children: node.children.map(contract),
});

const sized = Object.assign(document.createElement("style"), {
  textContent: ".culmen-sidebar-provider { --culmen-sidebar-height: 24rem; }",
});

const sidebar = (root: HTMLElement) => root.querySelector<HTMLElement>(".culmen-sidebar")!;
const panel = (root: HTMLElement) => root.querySelector<HTMLElement>(".culmen-sidebar__panel")!;
const trigger = (root: HTMLElement) =>
  root.querySelector<HTMLButtonElement>(".culmen-sidebar__trigger")!;
const entries = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLElement>(".culmen-sidebar__entry"),
];
const drawn = () => document.querySelector<HTMLElement>(".culmen-sidebar[data-narrow]");

const stay = (event: Event) => event.preventDefault();

const rem = (value: string) =>
  Number.parseFloat(value) * Number.parseFloat(getComputedStyle(document.documentElement).fontSize);

export function describeSidebar(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: SidebarContract = {}, width = "64rem") => {
    document.head.append(sized);
    const host = document.createElement("div");
    host.style.inlineSize = width;
    document.body.append(host);
    disposers.push(render(props, host));
    return host.querySelector<HTMLElement>(".culmen-sidebar-provider")!;
  };

  afterEach(async () => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    sized.remove();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("Sidebar in %s mode", (mode) => {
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

  describe("Sidebar spec conformance", () => {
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

    test("defaults to an expanded start sidebar labelled Main that collapses off canvas", () => {
      const nav = sidebar(mount());
      expect(nav.getAttribute("aria-label")).toBe("Main");
      expect(nav.dataset.side).toBe(spec.props.side.default);
      expect(nav.dataset.variant).toBe(spec.props.variant.default);
      expect(nav.dataset.collapsible).toBe(spec.props.collapsible.default);
      expect(nav.dataset.state).toBe("expanded");
    });

    test("marks one entry as the current page", () => {
      const current = mount().querySelectorAll('[aria-current="page"]');
      expect(current).toHaveLength(1);
      expect(current[0]!.textContent).toContain(sidebarFixture.items[0].label);
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe("Sidebar layout", () => {
    test("is as wide as --culmen-sidebar-width and as tall as --culmen-sidebar-height", () => {
      const root = mount();
      const style = getComputedStyle(root);
      const box = sidebar(root).getBoundingClientRect();
      expect(box.width).toBe(rem(style.getPropertyValue("--culmen-sidebar-width")));
      expect(box.height).toBe(rem(style.getPropertyValue("--culmen-sidebar-height")));
    });

    test("meets the 24 by 24 CSS pixel target size", () => {
      const root = mount();
      for (const target of [...entries(root), trigger(root)]) {
        const { width, height } = target.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });

    test("fills the current entry and no other", () => {
      const [current, other] = entries(mount()).map((entry) => getComputedStyle(entry));
      expect(current!.backgroundColor).not.toBe(other!.backgroundColor);
    });

    test("forwards class to the provider", () => {
      const root = mount({ class: "app-shell" });
      expect(root.classList.contains("culmen-sidebar-provider")).toBe(true);
      expect(root.classList.contains("app-shell")).toBe(true);
    });
  });

  describe.runIf(scripted)("Sidebar behavior", () => {
    test("collapses off canvas from the trigger and reports it", async () => {
      const onOpenChange = vi.fn();
      const root = mount({ onOpenChange });
      await userEvent.click(trigger(root));
      expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.anything());
      expect(trigger(root).getAttribute("aria-expanded")).toBe("false");
      expect(sidebar(root).dataset.state).toBe("collapsed");
      await expect.poll(() => getComputedStyle(panel(root)).visibility).toBe("hidden");
      await expect.poll(() => sidebar(root).getBoundingClientRect().width).toBe(0);
    });

    test("collapses to icon width", async () => {
      const root = mount({ collapsible: "icon", defaultOpen: false });
      const width = rem(getComputedStyle(root).getPropertyValue("--culmen-sidebar-width-icon"));
      await expect.poll(() => sidebar(root).getBoundingClientRect().width).toBe(width);
    });

    test("names an icon-only entry by its label and shows the label as a tooltip", async () => {
      const root = mount({ collapsible: "icon", defaultOpen: false });
      const [inbox] = entries(root);
      const label = inbox!.querySelector<HTMLElement>(".culmen-sidebar__label")!;
      expect(label.getBoundingClientRect().width).toBeLessThanOrEqual(1);
      await userEvent.hover(inbox!);
      const tooltip = await expect
        .poll(() => document.querySelector<HTMLElement>('[role="tooltip"]:not([hidden])'), {
          timeout: 2000,
        })
        .not.toBeNull()
        .then(() => document.querySelector<HTMLElement>('[role="tooltip"]:not([hidden])')!);
      expect(tooltip.textContent).toBe(sidebarFixture.items[0].label);
      expect(inbox!.getAttribute("aria-labelledby")).toBe(tooltip.id);
    });

    test("never collapses when collapsible is none", async () => {
      const root = mount({ collapsible: "none", defaultOpen: false });
      expect(sidebar(root).dataset.state).toBe("expanded");
    });

    test("toggles with Mod+B", async () => {
      const root = mount();
      trigger(root).focus();
      await userEvent.keyboard("{Control>}b{/Control}");
      expect(sidebar(root).dataset.state).toBe("collapsed");
      expect(trigger(root).getAttribute("aria-keyshortcuts")).toMatch(/B$/);
    });

    test("opens as a drawer when narrower than its breakpoint and closes on a link", async () => {
      const root = mount({}, "30rem");
      await expect.poll(() => sidebar(root)).toBeNull();
      await userEvent.click(trigger(root));
      await expect.poll(drawn).not.toBeNull();
      expect(drawn()!.closest('[role="dialog"]')).not.toBeNull();
      window.addEventListener("click", stay);
      disposers.push(() => window.removeEventListener("click", stay));
      await userEvent.click(drawn()!.querySelector("a")!);
      await expect.poll(drawn).toBeNull();
    });
  });

  describe("Sidebar in forced colors", () => {
    test.runIf(server.browser === "chromium")("outlines the current entry", async () => {
      await commands.emulateForcedColors(true);
      try {
        const [current] = entries(mount());
        expect(getComputedStyle(current!).outlineStyle).toBe("solid");
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });
}
