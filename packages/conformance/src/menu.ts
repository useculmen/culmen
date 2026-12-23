import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/menu";
import { propCases, type SpecProps } from "@culmen/core";
import { renderMarkup } from "./markup.ts";
import {
  button,
  expectNoAxeViolations,
  expectSheet,
  isOpen,
  settle,
  shape,
  usePhone,
} from "./overlay.ts";
import { afterEach, beforeAll, describe, expect, test, vi } from "vitest";
import { commands, page, server, userEvent } from "vitest/browser";

export interface MenuContract extends SpecProps<typeof spec> {
  class?: string;
  defaultOpen?: boolean;
  onAction?: (value: string) => void;
  onCheckedChange?: (checked: boolean) => void;
  onValueChange?: (value: string) => void;
  context?: boolean;
}

export type Render = (props: MenuContract, container: HTMLElement) => () => void;

export const items = [
  "Rename",
  "Duplicate",
  "Show hidden files",
  "Sort by name",
  "Sort by date",
  "Move to",
  "Delete",
] as const;

export const subItems = ["Inbox", "Archive"] as const;

const submenu = () => document.querySelectorAll<HTMLElement>(".culmen-menu")[1];

const highlightedIn = (container: HTMLElement | null | undefined) =>
  container?.querySelector(":scope > [data-highlighted], :scope > * > [data-highlighted]")
    ?.textContent;

const indicator = (item: Element) => getComputedStyle(item, "::before").visibility;

export const renderMenuMarkup: Render = (props, container) => {
  const { defaultOpen, ...given } = props;
  const dispose = renderMarkup(spec)(given, container);
  const root = container.querySelector<HTMLElement>(".culmen-menu")!;
  root.querySelectorAll(".culmen-menu__item").forEach((item, index) => {
    item.textContent = items[index]!;
  });
  const trigger = button("Actions", {
    id: `${root.id}-trigger`,
    "aria-haspopup": "menu",
    popovertarget: root.id,
  });
  root.setAttribute("aria-labelledby", trigger.id);
  container.prepend(trigger);
  if (defaultOpen) root.showPopover();
  return () => {
    dispose();
    container.replaceChildren();
  };
};

export function describeMenu(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  beforeAll(() => page.viewport(1280, 800));

  const mount = async (props: Partial<MenuContract> = {}) => {
    const host = document.createElement("main");
    host.style.padding = "20rem 24rem";
    document.body.append(host);
    disposers.push(render(props, host));
    await settle();
    return {
      trigger: host.querySelector<HTMLButtonElement>("button")!,
      menu: () => document.querySelector<HTMLElement>(".culmen-menu"),
    };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const cases = propCases(spec).map((props) => [JSON.stringify(props), props] as const);

  describe.each(["light", "dark"])("Menu in %s mode", (mode) => {
    test.each(cases)("%s passes axe while open", async (_, props) => {
      document.body.dataset.mode = mode;
      await mount({ ...props, defaultOpen: true });
      await expectNoAxeViolations();
    });
  });

  describe("Menu spec conformance", () => {
    test.each(cases)("renders the markup in the spec with %s", async (_, props) => {
      const { menu } = await mount({ ...props, defaultOpen: true });
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)(props, expected));
      expect(shape(menu()!, spec)).toEqual(shape(expected.firstElementChild!, spec));
    });

    test("shows the open menu in the top layer, named by its trigger", async () => {
      const { menu } = await mount({ defaultOpen: true });
      expect(isOpen(menu())).toBe(true);
      expect(menu()!.getAttribute("role")).toBe(spec.a11y.role);
      expect(menu()).toHaveAccessibleName("Actions");
      const item = menu()!.querySelectorAll(".culmen-menu__item");
      expect(item[1]!.getAttribute("aria-disabled")).toBe("true");
      expect(item[5]!).toHaveAttribute("aria-haspopup", "menu");
      expect(getComputedStyle(item[5]!, "::after").content).not.toBe("none");
      expect(item[6]!.hasAttribute("data-destructive")).toBe(true);
    });

    test("shows an indicator on checked checkbox and radio items only", async () => {
      const { menu } = await mount({ defaultOpen: true });
      const item = menu()!.querySelectorAll(".culmen-menu__item");
      expect(item[2]).toHaveAttribute("role", "menuitemcheckbox");
      expect([2, 3, 4].map((index) => indicator(item[index]!))).toEqual([
        "visible",
        "visible",
        "hidden",
      ]);
      expect(getComputedStyle(item[0]!, "::before").content).toBe("none");
    });

    test.runIf(scripted)("exposes every documented data attribute while open", async () => {
      const { menu } = await mount({ defaultOpen: true });
      for (const attribute of spec.dataAttributes)
        expect(menu()!.hasAttribute(attribute)).toBe(true);
    });

    test("defines every documented CSS variable", async () => {
      const { menu } = await mount({ defaultOpen: true });
      const style = getComputedStyle(menu()!);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the menu", async () => {
      const { menu } = await mount({ class: "app-actions", defaultOpen: true });
      expect(menu()!.classList).toContain("app-actions");
    });

    test("meets the 24 by 24 CSS pixel target size for every item", async () => {
      const { menu } = await mount({ defaultOpen: true });
      for (const item of menu()!.querySelectorAll(".culmen-menu__item"))
        expect(item.getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
    });
  });

  describe.runIf(scripted)("Menu behavior", () => {
    test("opens as a sheet on a phone, where a submenu takes its place", async () => {
      await usePhone();
      const onAction = vi.fn();
      const { trigger, menu } = await mount({ onAction });
      await userEvent.click(trigger);
      await expectSheet(menu, ".culmen-menu__item");
      await userEvent.click(page.getByRole("menuitem", { name: "Move to" }));
      await expect.element(page.getByRole("menuitem", { name: "Archive" })).toBeVisible();
      expect(page.getByRole("menuitem", { name: "Rename" }).query()).toBe(null);
      await userEvent.click(page.getByRole("menuitem", { name: "Archive" }));
      expect(onAction).toHaveBeenCalledOnce();
      await expect.poll(menu).toBe(null);
    });

    test("opens from the keyboard, moves with arrows and runs an item", async () => {
      const onAction = vi.fn();
      const { trigger, menu } = await mount({ onAction });
      trigger.focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => isOpen(menu())).toBe(true);
      const highlighted = () => menu()?.querySelector("[data-highlighted]")?.textContent;
      await expect.poll(highlighted).toBe("Rename");
      await userEvent.keyboard("{ArrowDown}");
      await expect.poll(highlighted).toBe("Duplicate");
      await userEvent.keyboard("{End}");
      await expect.poll(highlighted).toBe("Delete");
      await userEvent.keyboard("{Enter}");
      expect(onAction).toHaveBeenCalledExactlyOnceWith("delete");
      await expect.poll(() => isOpen(menu())).toBe(false);
      expect(document.activeElement).toBe(trigger);
    });

    test("toggles a checkbox item and picks a radio item without closing", async () => {
      const onCheckedChange = vi.fn();
      const onValueChange = vi.fn();
      const { trigger, menu } = await mount({ onCheckedChange, onValueChange });
      await userEvent.click(trigger);
      await expect.poll(() => isOpen(menu())).toBe(true);
      const item = () => menu()!.querySelectorAll<HTMLElement>(".culmen-menu__item");
      await userEvent.click(item()[2]!);
      await expect.poll(() => item()[2]!.getAttribute("aria-checked")).toBe("false");
      expect(onCheckedChange).toHaveBeenCalledExactlyOnceWith(false);
      await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
      await expect.poll(() => item()[4]!.getAttribute("aria-checked")).toBe("true");
      expect(item()[3]!.getAttribute("aria-checked")).toBe("false");
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith("date");
      expect(isOpen(menu())).toBe(true);
    });

    test("opens at the pointer on a right-click inside its context area", async () => {
      const { menu } = await mount({ context: true });
      const area = document.querySelector<HTMLElement>(".culmen-menu__context-trigger")!;
      const { left, top } = area.getBoundingClientRect();
      await userEvent.click(area, { button: "right", position: { x: 120, y: 40 } });
      await expect.poll(() => isOpen(menu())).toBe(true);
      const rect = menu()!.getBoundingClientRect();
      expect(Math.abs(rect.left - (left + 120))).toBeLessThanOrEqual(8);
      expect(Math.abs(rect.top - (top + 40))).toBeLessThanOrEqual(8);
    });

    test("opens on a keyboard context menu event and returns focus on Escape", async () => {
      const { menu } = await mount({ context: true });
      const control = document.querySelector<HTMLElement>(".culmen-menu__context-trigger button")!;
      control.focus();
      control.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
      await expect.poll(() => isOpen(menu())).toBe(true);
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => isOpen(menu())).toBe(false);
      expect(document.activeElement).toBe(control);
    });

    test.runIf(server.browser === "chromium")(
      "opens with Shift+F10 inside its context area and returns focus on Escape",
      async () => {
        const { menu } = await mount({ context: true });
        const control = document.querySelector<HTMLElement>(
          ".culmen-menu__context-trigger button",
        )!;
        control.focus();
        await userEvent.keyboard("{Shift>}{F10}{/Shift}");
        await expect.poll(() => isOpen(menu())).toBe(true);
        await userEvent.keyboard("{Escape}");
        await expect.poll(() => isOpen(menu())).toBe(false);
        expect(document.activeElement).toBe(control);
      },
    );

    test("opens a submenu with ArrowRight and returns to its trigger with ArrowLeft", async () => {
      const { trigger, menu } = await mount();
      trigger.focus();
      await userEvent.keyboard("{ArrowUp}");
      await expect.poll(() => isOpen(menu())).toBe(true);
      await userEvent.keyboard("{ArrowUp}{ArrowRight}");
      await expect.poll(() => highlightedIn(submenu())).toBe(subItems[0]);
      const sub = submenu()!;
      expect(isOpen(sub)).toBe(true);
      expect(sub.getBoundingClientRect().left).toBeGreaterThanOrEqual(
        menu()!.getBoundingClientRect().right - 8,
      );
      await userEvent.keyboard("{ArrowLeft}");
      await expect.poll(() => isOpen(sub)).toBe(false);
      await expect.poll(() => highlightedIn(menu())).toBe("Move to");
    });

    test("runs a submenu item and closes every menu", async () => {
      const onAction = vi.fn();
      const { trigger, menu } = await mount({ onAction });
      trigger.focus();
      await userEvent.keyboard("{ArrowUp}");
      await expect.poll(() => isOpen(menu())).toBe(true);
      await userEvent.keyboard("{ArrowUp}{ArrowRight}");
      await expect.poll(() => document.querySelectorAll(".culmen-menu").length).toBe(2);
      await userEvent.keyboard("{ArrowDown}{Enter}");
      expect(onAction).toHaveBeenCalledExactlyOnceWith("archive");
      await expect.poll(() => isOpen(menu())).toBe(false);
      expect(document.activeElement).toBe(trigger);
    });

    test("does not run a disabled item and closes on Escape", async () => {
      const onAction = vi.fn();
      const { trigger, menu } = await mount({ onAction });
      await userEvent.click(trigger);
      await expect.poll(() => isOpen(menu())).toBe(true);
      await userEvent.click(menu()!.querySelectorAll<HTMLElement>(".culmen-menu__item")[1]!, {
        force: true,
      });
      expect(onAction).not.toHaveBeenCalled();
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => isOpen(menu())).toBe(false);
      expect(document.activeElement).toBe(trigger);
    });
  });

  describe("Menu in forced colors", () => {
    test.runIf(server.browser === "chromium")("keeps a visible boundary", async () => {
      await commands.emulateForcedColors(true);
      try {
        const { menu } = await mount({ defaultOpen: true });
        const style = getComputedStyle(menu()!);
        expect(style.borderTopStyle).toBe("solid");
        expect(Number.parseFloat(style.borderTopWidth)).toBeGreaterThanOrEqual(1);
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });
}
