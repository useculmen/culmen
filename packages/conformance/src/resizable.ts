import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/resizable";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure, type Structure } from "./markup.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export const resizableFixture = {
  panels: [
    { id: "files", label: "Files", size: 30, min: 20 },
    { id: "code", label: "Code", size: 70 },
  ],
  handle: "Resize",
} as const;

export interface ResizableContract extends SpecProps<typeof spec> {
  class?: string;
  collapsible?: boolean;
  onLayoutChange?: (layout: number[]) => void;
}

export type Render = (props: ResizableContract, container: HTMLElement) => () => void;

const kept = new Set(["class", "id", "role", "tabindex"]);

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

const handle = (root: HTMLElement) => root.querySelector<HTMLElement>('[role="separator"]')!;
const panels = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLElement>(".culmen-resizable__panel"),
];
const settled = async (root: HTMLElement) => {
  await expect.poll(() => handle(root).getAttribute("aria-valuenow")).not.toBeNull();
  return root;
};

const line = (root: HTMLElement) => getComputedStyle(handle(root), "::before");

export function describeResizable(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: ResizableContract = {}) => {
    const host = document.createElement("main");
    host.style.cssText =
      "inline-size: 30rem; block-size: 12rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render(props, host));
    return host.querySelector<HTMLElement>(".culmen-resizable")!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("Resizable in %s mode", (mode) => {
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

  describe("Resizable spec conformance", () => {
    test.each(propCases(spec).map((props) => [JSON.stringify(props), props] as const))(
      "renders the markup in the spec with %s",
      async (_, props) => {
        const rendered = await settled(mount(props));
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

  describe("Resizable layout", () => {
    test("sizes panels from their flex basis and lays them along the orientation", () => {
      for (const orientation of spec.props.orientation.type) {
        const root = mount({ orientation });
        const [first, second] = panels(root).map((panel) => panel.getBoundingClientRect());
        const axis = orientation === "horizontal" ? "width" : "height";
        expect(Math.round((first![axis] / (first![axis] + second![axis])) * 100)).toBe(30);
      }
    });

    test("gives the handle a 24 CSS pixel target without taking space from the panels", () => {
      const root = mount();
      const { width } = handle(root).getBoundingClientRect();
      const total = panels(root).reduce(
        (sum, panel) => sum + panel.getBoundingClientRect().width,
        0,
      );
      expect(width).toBeGreaterThanOrEqual(24);
      expect(Math.round(total)).toBe(Math.round(root.getBoundingClientRect().width));
    });

    test("draws the handle's line", () => {
      expect(line(mount()).borderInlineStartStyle).toBe("solid");
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-editor" });
      expect(root.classList.contains("culmen-resizable")).toBe(true);
      expect(root.classList.contains("app-editor")).toBe(true);
    });
  });

  describe.runIf(scripted)("Resizable behavior", () => {
    test("runs the separator across the panels' axis", () => {
      expect(handle(mount()).getAttribute("aria-orientation")).toBe("vertical");
      expect(handle(mount({ orientation: "vertical" })).getAttribute("aria-orientation")).toBe(
        "horizontal",
      );
    });

    test("resizes with the arrow keys and reports the layout", async () => {
      const onLayoutChange = vi.fn();
      const root = await settled(mount({ onLayoutChange }));
      handle(root).focus();
      await userEvent.keyboard("{ArrowRight}");
      const [layout] = onLayoutChange.mock.calls.at(-1)!;
      expect(layout[0]).toBeGreaterThan(30);
      expect(Number(handle(root).getAttribute("aria-valuenow"))).toBe(Math.round(layout[0]));
    });

    test("collapses a collapsible panel with Enter and takes it out of the tab order", async () => {
      const root = await settled(mount({ collapsible: true }));
      handle(root).focus();
      await userEvent.keyboard("{Enter}");
      expect(panels(root)[0]!.hasAttribute("data-collapsed")).toBe(true);
      expect(panels(root)[0]!.inert).toBe(true);
    });
  });

  describe("Resizable in forced colors", () => {
    test.runIf(server.browser === "chromium")("draws the handle's line in CanvasText", async () => {
      await commands.emulateForcedColors(true);
      try {
        const probe = document.createElement("span");
        probe.style.color = "CanvasText";
        document.body.append(probe);
        expect(line(mount()).borderInlineStartColor).toBe(getComputedStyle(probe).color);
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });
}
