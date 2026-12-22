import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/scroll-area";
import axe from "axe-core";
import { renderMarkup, structure, type Structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export const scrollAreaFixture = {
  label: "Release tags",
  items: [
    "v1.2.30 adds themed scrollbars to every scroll area",
    ...Array.from({ length: 29 }, (_, index) => `v1.2.${29 - index}`),
  ],
};

export interface ScrollAreaContract {
  class?: string;
}

export type Render = (props: ScrollAreaContract, container: HTMLElement) => () => void;

const runtime = /^data-(slot|at-|overflow-|visible|hovering|scrolling)/;

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(([name]) => name !== "style" && !runtime.test(name)),
  ),
  children: node.attributes.class?.includes("culmen-scroll-area__content")
    ? []
    : node.children.map(contract),
  text: null,
});

const part = (root: HTMLElement, name: string) =>
  root.querySelector<HTMLElement>(`.culmen-scroll-area__${name}`)!;

const bar = (root: HTMLElement, orientation: "vertical" | "horizontal") => {
  const scrollbar = root.querySelector<HTMLElement>(
    `.culmen-scroll-area__scrollbar[data-orientation="${orientation}"]`,
  )!;
  return { scrollbar, thumb: scrollbar.querySelector<HTMLElement>(".culmen-scroll-area__thumb")! };
};

const rem = (value: string) =>
  parseFloat(value) * parseFloat(getComputedStyle(document.documentElement).fontSize);

export function describeScrollArea(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: ScrollAreaContract = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "background: var(--culmen-color-bg-canvas); white-space: nowrap";
    const size = document.createElement("style");
    size.textContent = ".culmen-scroll-area { inline-size: 12rem; block-size: 8rem }";
    host.append(size);
    document.body.append(host);
    disposers.push(render(props, host));
    const root = host.querySelector<HTMLElement>(".culmen-scroll-area")!;
    const content = part(root, "content");
    if (content.childElementCount === 0) {
      content.replaceChildren(
        ...scrollAreaFixture.items.map((item) => {
          const line = document.createElement("p");
          line.textContent = item;
          return line;
        }),
      );
    }
    return root;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("ScrollArea in %s mode", (mode) => {
    test("passes axe", async () => {
      document.body.dataset.mode = mode;
      mount();
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("ScrollArea spec conformance", () => {
    test("renders the markup in the spec", () => {
      const rendered = mount();
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({}, expected));
      expect(contract(structure(rendered))).toEqual(
        contract(structure(expected.firstElementChild!)),
      );
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe("ScrollArea layout", () => {
    test("fills the root with a viewport that scrolls its content", () => {
      const root = mount();
      const viewport = part(root, "viewport");
      expect(viewport.getBoundingClientRect().height).toBe(root.getBoundingClientRect().height);
      expect(viewport.getBoundingClientRect().width).toBe(root.getBoundingClientRect().width);
      expect(viewport.scrollHeight).toBeGreaterThan(viewport.clientHeight);
    });

    test("scrolls with the keyboard once the viewport has focus", async () => {
      const viewport = part(mount(), "viewport");
      viewport.focus();
      await userEvent.keyboard("{End}");
      await expect.poll(() => viewport.scrollTop).toBeGreaterThan(0);
    });

    test("shows a focus ring on the viewport", async () => {
      const viewport = part(mount(), "viewport");
      await userEvent.tab();
      expect(document.activeElement).toBe(viewport);
      expect(getComputedStyle(viewport).outlineStyle).toBe("solid");
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-tags" });
      expect(root.classList.contains("culmen-scroll-area")).toBe(true);
      expect(root.classList.contains("app-tags")).toBe(true);
    });
  });

  describe.runIf(!scripted)("ScrollArea without script", () => {
    test.runIf(server.browser !== "firefox")("keeps the slim native scrollbar", () => {
      expect(getComputedStyle(part(mount(), "viewport")).scrollbarWidth).toBe("thin");
    });

    test("colors the native scrollbar and hides the custom one", () => {
      const root = mount();
      expect(getComputedStyle(part(root, "viewport")).scrollbarColor).not.toBe("auto");
      for (const scrollbar of root.querySelectorAll(".culmen-scroll-area__scrollbar"))
        expect(getComputedStyle(scrollbar).opacity).toBe("0");
    });
  });

  describe.runIf(!scripted)("Scrollers in a Culmen root", () => {
    test("share the color of the ScrollArea thumb, and stay native in forced colors", async () => {
      const viewport = part(mount(), "viewport");
      const pane = document.createElement("div");
      pane.style.overflow = "auto";
      document.body.append(pane);
      const { scrollbarColor } = getComputedStyle(pane);
      expect(scrollbarColor).not.toBe("auto");
      expect(scrollbarColor).toBe(getComputedStyle(viewport).scrollbarColor);
      if (server.browser !== "chromium") return;
      await commands.emulateForcedColors(true);
      try {
        expect(getComputedStyle(pane).scrollbarColor).toBe("auto");
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });

  describe.runIf(scripted)("ScrollArea behavior", () => {
    test("hides the native scrollbar and shows the themed ones on hover", async () => {
      const root = mount();
      expect(getComputedStyle(part(root, "viewport")).scrollbarWidth).toBe("none");
      await userEvent.hover(part(root, "viewport"));
      for (const orientation of ["vertical", "horizontal"] as const) {
        const { scrollbar } = bar(root, orientation);
        await expect.poll(() => getComputedStyle(scrollbar).opacity).toBe("1");
      }
    });

    test("draws a slim vertical track at the end edge with a rounded thumb", async () => {
      const root = mount();
      const { scrollbar, thumb } = bar(root, "vertical");
      const size = rem(
        getComputedStyle(root).getPropertyValue("--culmen-scroll-area-scrollbar-size"),
      );
      await expect.poll(() => scrollbar.getBoundingClientRect().width).toBe(size);
      const track = scrollbar.getBoundingClientRect();
      const box = thumb.getBoundingClientRect();
      expect(track.right).toBe(root.getBoundingClientRect().right);
      expect(box.width).toBe(size - 2);
      expect(box.height).toBeGreaterThan(0);
      expect(box.height).toBeLessThan(track.height);
      expect(getComputedStyle(thumb).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
      expect(getComputedStyle(thumb).borderTopLeftRadius).not.toBe("0px");
    });

    test("draws a slim horizontal track along the bottom edge", async () => {
      const root = mount();
      const { scrollbar, thumb } = bar(root, "horizontal");
      const size = rem(
        getComputedStyle(root).getPropertyValue("--culmen-scroll-area-scrollbar-size"),
      );
      await expect.poll(() => scrollbar.getBoundingClientRect().height).toBe(size);
      const track = scrollbar.getBoundingClientRect();
      const box = thumb.getBoundingClientRect();
      expect(track.bottom).toBe(root.getBoundingClientRect().bottom);
      expect(box.height).toBe(size - 2);
      expect(box.width).toBeGreaterThan(0);
      expect(box.width).toBeLessThan(track.width * 0.9);
    });

    test("changes the thumb color under the pointer", async () => {
      const { thumb } = bar(mount(), "vertical");
      const before = getComputedStyle(thumb).backgroundColor;
      await userEvent.hover(thumb);
      expect(getComputedStyle(thumb).backgroundColor).not.toBe(before);
    });

    test("moves the thumb as the viewport scrolls", async () => {
      const root = mount();
      const viewport = part(root, "viewport");
      const { thumb } = bar(root, "vertical");
      const before = thumb.getBoundingClientRect().top;
      viewport.scrollTop = viewport.scrollHeight;
      await expect.poll(() => thumb.getBoundingClientRect().top).toBeGreaterThan(before);
    });
  });

  describe("ScrollArea in forced colors", () => {
    test.runIf(server.browser === "chromium")("draws the thumb in CanvasText", async () => {
      await commands.emulateForcedColors(true);
      try {
        const thumb = getComputedStyle(part(mount(), "thumb")).backgroundColor;
        const probe = document.createElement("span");
        probe.style.color = "CanvasText";
        document.body.append(probe);
        expect(thumb).toBe(getComputedStyle(probe).color);
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });
}
