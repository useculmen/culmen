import {
  chatWidgetViews,
  type ChangeDetails,
  type ChatWidgetOpenReason,
  type ChatWidgetView,
} from "@culmen/core";
import spec from "@culmen/core/specs/chat-widget";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { renderMarkup } from "./markup.ts";
import { animationsDone, expectNoAxeViolations, isOpen, usePhone } from "./overlay.ts";
import { describeStatic, type StaticContract } from "./static.ts";

export interface ChatWidgetContract extends StaticContract<typeof spec> {
  title?: string;
  description?: string;
  footer?: string;
  defaultOpen?: boolean;
  view?: ChatWidgetView;
  defaultView?: ChatWidgetView;
  dockable?: boolean;
  unread?: number;
  greeting?: string;
  launcherLabel?: string;
  actions?: readonly string[];
  onAction?: (action: string) => void;
  onBack?: () => void;
  onOpenChange?: (open: boolean, details: ChangeDetails<ChatWidgetOpenReason>) => void;
  onViewChange?: (view: ChatWidgetView, details: ChangeDetails<"trigger-press">) => void;
  onGreetingDismiss?: () => void;
}

export type Render = (props: ChatWidgetContract, container: HTMLElement) => () => void;

export const chatWidgetFixture = {
  title: "Ask Northwind",
  description: "Usually answers in a minute",
  children: "How can we help?",
  footer: "Write a message",
  defaultOpen: true,
} as const satisfies ChatWidgetContract;

export const renderChatWidgetMarkup: Render = (
  { defaultOpen, view, defaultView, ...given },
  container,
) => {
  const dispose = renderMarkup(spec)(given, container);
  const root = container.querySelector<HTMLElement>(".culmen-chat-widget:last-of-type")!;
  root.dataset.view = view ?? defaultView ?? "corner";
  root.toggleAttribute("data-open", defaultOpen === true);
  if (root.isConnected) root.showPopover();
  return dispose;
};

const part = (root: Element, name: string) =>
  root.querySelector<HTMLElement>(`.culmen-chat-widget__${name}`)!;

const button = (name: string) => page.getByRole("button", { name, exact: true });

const panelBox = async (root: Element) => {
  await animationsDone();
  const { left, right, top, bottom, width, height } = part(root, "panel").getBoundingClientRect();
  return { left, right, top, bottom, width, height };
};

const space = () =>
  getComputedStyle(document.documentElement).getPropertyValue("--culmen-chat-widget-space");

const isPanelShown = (root: Element) =>
  part(root, "panel").checkVisibility({ visibilityProperty: true, opacityProperty: true });

export function describeChatWidget(render: Render, { scripted = true } = {}) {
  beforeEach(() => page.viewport(1280, 800));

  const mount = describeStatic(spec, render, chatWidgetFixture, renderChatWidgetMarkup);

  describe("ChatWidget layout", () => {
    test("shows above the page, named and described", () => {
      const root = mount();
      expect(isOpen(root)).toBe(true);
      expect(part(root, "panel").getAttribute("role")).toBe(spec.a11y.role);
      expect(part(root, "panel")).toHaveAccessibleName("Ask Northwind");
      expect(part(root, "panel")).toHaveAccessibleDescription("Usually answers in a minute");
    });

    test("shows only its button while closed, in the corner", async () => {
      const root = mount({ defaultOpen: false });
      await animationsDone();
      expect(isPanelShown(root)).toBe(false);
      const { right, bottom, width, height } = part(root, "launcher").getBoundingClientRect();
      expect([right, bottom, width, height]).toEqual([1260, 780, 56, 56]);
    });

    test("puts the panel in the place of the button", async () => {
      const root = mount();
      expect(await panelBox(root)).toMatchObject({ right: 1260, bottom: 780, width: 400 });
      expect(getComputedStyle(part(root, "launcher")).visibility).toBe("hidden");
    });

    test("sits in the other corner with align start", async () => {
      const root = mount({ align: "start" });
      expect(await panelBox(root)).toMatchObject({ left: 20, bottom: 780 });
    });

    test("grows from its corner at the large size", async () => {
      const root = mount({ defaultView: "large" });
      expect(await panelBox(root)).toMatchObject({ right: 1260, top: 20, bottom: 780, width: 768 });
    });

    test("fills the side of the page and tells the page how much space it takes", async () => {
      const root = mount({ defaultView: "side" });
      expect(await panelBox(root)).toMatchObject({ right: 1280, top: 0, bottom: 800, width: 416 });
      expect(space()).toBe("26rem");
      root.removeAttribute("data-open");
      expect(space()).toBe("0rem");
    });

    test("uses the corner for the side view where the page has no room", async () => {
      await page.viewport(900, 800);
      const root = mount({ defaultView: "side" });
      expect(await panelBox(root)).toMatchObject({ right: 880, bottom: 780, width: 400 });
    });

    test.each(chatWidgetViews)("covers a phone in the %s view and passes axe", async (view) => {
      await usePhone();
      const root = mount({ defaultView: view });
      expect(await panelBox(root)).toMatchObject({ left: 0, top: 0, width: 390, height: 664 });
      expect(getComputedStyle(part(root, "expand")).display).toBe("none");
      await expectNoAxeViolations();
    });

    test("scrolls long content between the header and the footer", async () => {
      const root = mount();
      const body = part(root, "body");
      body.innerHTML = '<div style="block-size: 100rem"></div>';
      const { bottom } = await panelBox(root);
      expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
      expect(part(root, "footer").getBoundingClientRect().bottom).toBeLessThanOrEqual(bottom);
    });

    test("lets the page behind its empty space take a press", async () => {
      const root = mount({ defaultOpen: false });
      await animationsDone();
      expect(root.contains(document.elementFromPoint(1240, 600))).toBe(false);
    });
  });

  describe.runIf(scripted)("ChatWidget behavior", () => {
    test("opens from its button, focuses the panel and gives focus back", async () => {
      const onOpenChange = vi.fn();
      const root = mount({ defaultOpen: false, onOpenChange });
      expect(part(root, "body")).toBeNull();
      await userEvent.click(button("Ask Northwind"));
      await expect.poll(() => document.activeElement).toBe(part(root, "panel"));
      await animationsDone();
      expect(isPanelShown(root)).toBe(true);
      await userEvent.click(button("Minimize"));
      await expect.poll(() => document.activeElement).toBe(part(root, "launcher"));
      expect(onOpenChange.mock.calls.map(([open, { reason }]) => [open, reason] as const)).toEqual([
        [true, "trigger-press"],
        [false, "close-press"],
      ]);
    });

    test("does not take focus when it is open from the start", async () => {
      mount();
      await animationsDone();
      expect(document.activeElement).toBe(document.body);
    });

    test("keeps its content while it is minimized", async () => {
      const root = mount();
      const body = part(root, "body");
      await userEvent.click(button("Minimize"));
      await animationsDone();
      expect(isPanelShown(root)).toBe(false);
      expect(part(root, "body")).toBe(body);
    });

    test("minimizes on Escape, except in the side view", async () => {
      const root = mount({ dockable: true });
      await userEvent.click(button("Dock to the side"));
      await userEvent.keyboard("{Escape}");
      expect(root.hasAttribute("data-open")).toBe(true);
      await userEvent.click(button("Move to the corner"));
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => root.hasAttribute("data-open")).toBe(false);
    });

    test("grows and goes back from the same button, which keeps focus", async () => {
      const onViewChange = vi.fn();
      const root = mount({ onViewChange });
      await userEvent.click(button("Expand"));
      await expect.poll(() => root.dataset.view).toBe("large");
      expect(document.activeElement).toBe(button("Move to the corner").element());
      await userEvent.click(button("Move to the corner"));
      await expect.poll(() => root.dataset.view).toBe("corner");
      expect(onViewChange.mock.calls.map(([view]) => view)).toEqual(["large", "corner"]);
    });

    test("stays as it is when the app refuses", async () => {
      const root = mount({
        onOpenChange: (_, details) => details.cancel(),
        onViewChange: (_, details) => details.cancel(),
      });
      await userEvent.click(button("Expand"));
      await userEvent.click(button("Minimize"));
      await animationsDone();
      expect([root.dataset.view, root.hasAttribute("data-open")]).toEqual(["corner", true]);
    });

    test("counts unread messages on the button and in its name", async () => {
      const root = mount({ defaultOpen: false, unread: 12, launcherLabel: "Help" });
      await expect.element(button("Help, 12 unread messages")).toBeVisible();
      expect(part(root, "unread").textContent).toBe("9+");
      expect(part(root, "launcher-label").textContent).toBe("Help");
      await expectNoAxeViolations();
    });

    test("greets until the greeting is dismissed", async () => {
      const onGreetingDismiss = vi.fn();
      const root = mount({
        defaultOpen: false,
        greeting: "Need help choosing a plan?",
        onGreetingDismiss,
      });
      await expectNoAxeViolations();
      await userEvent.click(button("Dismiss"));
      await expect.poll(() => part(root, "greeting")).toBeNull();
      expect(onGreetingDismiss).toHaveBeenCalledOnce();
      expect(document.activeElement).toBe(part(root, "launcher"));
      expect(root.hasAttribute("data-open")).toBe(false);
    });

    test("opens from its greeting, which does not come back", async () => {
      const root = mount({ defaultOpen: false, greeting: "Need help?" });
      await userEvent.click(button("Need help?"));
      await expect.poll(() => root.hasAttribute("data-open")).toBe(true);
      await userEvent.click(button("Minimize"));
      await animationsDone();
      expect(part(root, "greeting")).toBeNull();
      expect(document.activeElement).toBe(part(root, "launcher"));
    });

    test("folds its actions into a menu, and shows them at the large size", async () => {
      const onAction = vi.fn();
      const actions = ["New conversation", "History"];
      const root = mount({ actions, onAction });
      await userEvent.click(button("More actions"));
      await userEvent.click(page.getByRole("menuitem", { name: "History" }));
      expect(root.hasAttribute("data-open")).toBe(true);
      await userEvent.click(button("Expand"));
      await userEvent.click(button("New conversation"));
      expect(onAction.mock.calls.flat()).toEqual(["History", "New conversation"]);
    });

    test("goes back from its header", async () => {
      const onBack = vi.fn();
      mount({ onBack });
      await userEvent.click(button("Back"));
      expect(onBack).toHaveBeenCalledOnce();
    });

    test("minimizes on Escape where the side view shows in the corner", async () => {
      await page.viewport(900, 800);
      const root = mount({ defaultView: "side" });
      part(root, "panel").focus();
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => root.hasAttribute("data-open")).toBe(false);
    });

    test("can leave the side view on the narrowest screen that has room for it", async () => {
      await page.viewport(1024, 768);
      const root = mount({ defaultView: "side", dockable: true });
      expect(await panelBox(root)).toMatchObject({ top: 0, height: 768 });
      await userEvent.click(button("Move to the corner"));
      await expect.poll(() => root.dataset.view).toBe("corner");
    });

    test("leaves focus on the page when a control the person left goes away", async () => {
      const root = mount();
      const row = part(root, "body").appendChild(document.createElement("button"));
      row.focus();
      row.blur();
      await animationsDone();
      row.remove();
      await animationsDone();
      expect(document.activeElement).toBe(document.body);
    });

    test("brings the first Tab into a panel that covers the page from the start", async () => {
      await usePhone();
      document.body.append(document.createElement("button"));
      const root = mount();
      await userEvent.keyboard("{Tab}");
      expect(part(root, "panel").contains(document.activeElement)).toBe(true);
    });

    test("takes focus when the control that had it leaves the panel", async () => {
      const root = mount();
      const row = part(root, "body").appendChild(document.createElement("button"));
      row.focus();
      row.remove();
      await expect.poll(() => document.activeElement).toBe(part(root, "panel"));
    });

    test("keeps focus inside on a phone, and lets it leave on a wide screen", async () => {
      const root = mount();
      const panel = part(root, "panel");
      expect(panel.hasAttribute("aria-modal")).toBe(false);
      await usePhone();
      await expect.poll(() => panel.getAttribute("aria-modal")).toBe("true");
      panel.focus();
      await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
      expect(panel.contains(document.activeElement)).toBe(true);
      for (let press = 0; press < 4; press += 1) {
        await userEvent.keyboard("{Tab}");
        expect(panel.contains(document.activeElement)).toBe(true);
      }
    });

    test("stays above the on-screen keyboard of a phone, and keeps its size on zoom", async () => {
      await usePhone();
      const root = mount();
      const { visualViewport } = window;
      const shown = Object.assign(new EventTarget(), { height: 364, offsetTop: 0, scale: 1 });
      const spy = vi.spyOn(window, "visualViewport", "get").mockReturnValue(shown as never);
      await userEvent.click(button("Minimize"));
      await userEvent.click(button("Ask Northwind"));
      expect(await panelBox(root)).toMatchObject({ top: 0, bottom: 364 });
      shown.height = 664;
      shown.dispatchEvent(new Event("resize"));
      expect(await panelBox(root)).toMatchObject({ top: 0, bottom: 664 });
      Object.assign(shown, { height: 332, scale: 2 }).dispatchEvent(new Event("resize"));
      expect(await panelBox(root)).toMatchObject({ top: 0, bottom: 664 });
      spy.mockRestore();
      expect(window.visualViewport).toBe(visualViewport);
    });
  });
}
