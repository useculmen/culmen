import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/drawer";
import { propCases, type SpecProps } from "@culmen/core";
import { renderMarkup } from "./markup.ts";
import {
  animationsDone,
  button,
  expectNoAxeViolations,
  isOpen,
  settle,
  shape,
  visibleIn,
} from "./overlay.ts";
import { afterEach, beforeAll, describe, expect, test, vi } from "vitest";
import { commands, page, server, userEvent } from "vitest/browser";

export interface DrawerContract extends SpecProps<typeof spec> {
  class?: string;
  title: string;
  description: string;
  defaultOpen?: boolean;
  snapPoints?: number[];
  onSnapPointChange?: (point: unknown) => void;
}

export type Render = (props: DrawerContract, container: HTMLElement) => () => void;

export const renderDrawerMarkup: Render = (props, container) => {
  const { defaultOpen, ...given } = props;
  const dispose = renderMarkup(spec)(given, container);
  const root = container.querySelector<HTMLElement>(".culmen-drawer")!;
  root.append(button("Close", { popovertarget: root.id, popovertargetaction: "hide" }));
  container.prepend(button("Filters", { popovertarget: root.id }));
  if (defaultOpen) root.showPopover();
  return () => {
    dispose();
    container.replaceChildren();
  };
};

const sides = spec.props.side.type;

const drawer = () => document.querySelector<HTMLElement>(".culmen-drawer");

const heightInTenths = () =>
  Math.round(10 * (1 - drawer()!.getBoundingClientRect().top / innerHeight));

const open = () => isOpen(drawer()?.closest("[popover]") ?? null);

export function describeDrawer(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  beforeAll(() => page.viewport(1280, 800));

  const mount = async (props: Partial<DrawerContract> = {}) => {
    const host = document.createElement("div");
    document.body.append(host);
    disposers.push(
      render({ title: "Filters", description: "Narrow the list of projects.", ...props }, host),
    );
    await settle();
    return host.querySelector<HTMLButtonElement>("button")!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const cases = propCases(spec).map((props) => [JSON.stringify(props), props] as const);

  describe.each(["light", "dark"])("Drawer in %s mode", (mode) => {
    test.each(cases)("%s passes axe while open", async (_, props) => {
      document.body.dataset.mode = mode;
      await mount({ ...props, defaultOpen: true });
      await expectNoAxeViolations();
    });
  });

  describe("Drawer spec conformance", () => {
    test.each(cases)("renders the markup in the spec with %s", async (_, props) => {
      await mount({ ...props, defaultOpen: true });
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({ ...props, title: "", description: "" }, expected));
      expect(shape(drawer()!, spec)).toEqual(shape(expected.firstElementChild!, spec));
    });

    test("shows the open drawer in the top layer, named and described", async () => {
      await mount({ defaultOpen: true });
      expect(open()).toBe(true);
      expect(drawer()!.dataset.side).toBe(spec.props.side.default);
      expect(drawer()!.getAttribute("role")).toBe(spec.a11y.role);
      expect(drawer()).toHaveAccessibleName("Filters");
      expect(drawer()).toHaveAccessibleDescription("Narrow the list of projects.");
    });

    test.each(sides)("sits against the %s edge of the viewport", async (side) => {
      await mount({ side, defaultOpen: true });
      const edge = () => {
        const rect = drawer()!.getBoundingClientRect();
        return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom }[side];
      };
      const expected = { left: 0, right: innerWidth, top: 0, bottom: innerHeight }[side];
      await expect.poll(() => Math.round(edge())).toBe(expected);
    });

    test("keeps a side drawer narrower than the viewport", async () => {
      await page.viewport(360, 640);
      try {
        await mount({ defaultOpen: true });
        expect(drawer()!.getBoundingClientRect().width).toBeLessThan(360);
      } finally {
        await page.viewport(1280, 800);
      }
    });

    test.runIf(scripted)("exposes every documented data attribute while open", async () => {
      await mount({ defaultOpen: true });
      for (const attribute of spec.dataAttributes)
        expect(drawer()!.hasAttribute(attribute)).toBe(true);
    });

    test("follows the pointer without easing while it is dragged", async () => {
      await mount({ defaultOpen: true });
      const root = drawer()!;
      expect(getComputedStyle(root).transitionDuration).not.toBe("0s");
      root.dataset.dragging = "";
      expect(getComputedStyle(root).transitionProperty).toBe("none");
    });

    test("keeps the title in view while long content scrolls", async () => {
      await page.viewport(1280, 800);
      await mount({ defaultOpen: true });
      const root = document.querySelector<HTMLElement>(".culmen-drawer")!;
      await animationsDone();
      const content = document.createElement("div");
      content.innerHTML =
        '<div style="block-size: 100rem"></div><input aria-label="Name" /><div style="block-size: 100rem"></div>';
      root.querySelector(".culmen-drawer__description")!.after(content);
      const pinned = ["title"].map((part) => root.querySelector(`.culmen-drawer__${part}`)!);
      root.scrollTop = root.scrollHeight / 2;
      for (const part of pinned) expect(visibleIn(part, root)).toBe(true);
      const { top } = root.getBoundingClientRect();
      expect(pinned[0]!.getBoundingClientRect().top - top).toBeLessThanOrEqual(1);
      root.scrollTop = 0;
      content.querySelector("input")!.focus();
      const field = content.querySelector("input")!.getBoundingClientRect();
      for (const part of pinned) {
        const box = part.getBoundingClientRect();
        expect(field.top >= box.bottom || field.bottom <= box.top).toBe(true);
      }
    });

    test("defines every documented CSS variable", async () => {
      await mount({ defaultOpen: true });
      const style = getComputedStyle(drawer()!);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the drawer", async () => {
      await mount({ class: "app-filters", defaultOpen: true });
      expect(drawer()!.classList).toContain("app-filters");
    });
  });

  describe("Drawer behavior", () => {
    test("opens from its trigger and closes with its close button", async () => {
      const trigger = await mount();
      await userEvent.click(trigger);
      await expect.poll(open).toBe(true);
      await userEvent.click(drawer()!.querySelector("button")!);
      await expect.poll(open).toBe(false);
    });

    test.runIf(scripted)(
      "moves focus inside, closes on Escape and returns focus to the trigger",
      async () => {
        const trigger = await mount();
        trigger.focus();
        await userEvent.keyboard("{Enter}");
        await expect.poll(open).toBe(true);
        expect(drawer()!.contains(document.activeElement)).toBe(true);
        await userEvent.keyboard("{Tab}");
        expect(drawer()!.contains(document.activeElement)).toBe(true);
        await userEvent.keyboard("{Escape}");
        await expect.poll(open).toBe(false);
        expect(document.activeElement).toBe(trigger);
      },
    );
  });

  test.runIf(scripted)("rests at its set heights, moved by its handle and arrow keys", async () => {
    const onSnapPointChange = vi.fn();
    await mount({ defaultOpen: true, side: "bottom", snapPoints: [0.4, 0.8], onSnapPointChange });
    await expect.poll(heightInTenths).toBe(4);
    const handle = page.getByRole("button", { name: "Resize" });
    await userEvent.click(handle);
    await expect.poll(heightInTenths).toBe(8);
    (handle.element() as HTMLElement).focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(heightInTenths).toBe(4);
    expect(onSnapPointChange.mock.calls.flat()).toEqual([0.8, 0.4]);
  });

  describe("Drawer in forced colors", () => {
    test.runIf(server.browser === "chromium")(
      "keeps a visible boundary on its inner edge",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          await mount({ defaultOpen: true });
          const style = getComputedStyle(drawer()!);
          expect(style.borderLeftStyle).toBe("solid");
          expect(Number.parseFloat(style.borderLeftWidth)).toBeGreaterThanOrEqual(1);
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });
}
