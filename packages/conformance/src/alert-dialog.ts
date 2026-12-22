import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/alert-dialog";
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
import { afterEach, describe, expect, test } from "vitest";
import { commands, page, server, userEvent } from "vitest/browser";

export interface AlertDialogContract {
  class?: string;
  title: string;
  description: string;
  defaultOpen?: boolean;
}

export type Render = (props: AlertDialogContract, container: HTMLElement) => () => void;

export const renderAlertDialogMarkup: Render = (props, container) => {
  const { defaultOpen, ...given } = props;
  const dispose = renderMarkup(spec)(given, container);
  const root = container.querySelector<HTMLElement>(".culmen-alert-dialog")!;
  const hide = { popovertarget: root.id, popovertargetaction: "hide" };
  root
    .querySelector(".culmen-alert-dialog__actions")!
    .append(button("Cancel", hide), button("Delete", hide));
  container.prepend(button("Delete project", { popovertarget: root.id }));
  if (defaultOpen) root.showPopover();
  return () => {
    dispose();
    container.replaceChildren();
  };
};

export function describeAlertDialog(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = async (props: Partial<AlertDialogContract> = {}) => {
    const host = document.createElement("div");
    document.body.append(host);
    disposers.push(
      render(
        {
          title: "Delete this project?",
          description: "Its files and history are removed for everyone.",
          ...props,
        },
        host,
      ),
    );
    await settle();
    return {
      trigger: host.querySelector<HTMLButtonElement>("button")!,
      dialog: () => document.querySelector<HTMLElement>(".culmen-alert-dialog"),
    };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  test.each(["light", "dark"])("AlertDialog passes axe while open in %s mode", async (mode) => {
    document.body.dataset.mode = mode;
    await mount({ defaultOpen: true });
    await expectNoAxeViolations();
  });

  describe("AlertDialog spec conformance", () => {
    test("renders the markup in the spec", async () => {
      const { dialog } = await mount({ defaultOpen: true });
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({ title: "", description: "" }, expected));
      expect(shape(dialog()!, spec)).toEqual(shape(expected.firstElementChild!, spec));
    });

    test("shows the open alert dialog in the top layer, named and described", async () => {
      const { dialog } = await mount({ defaultOpen: true });
      const root = dialog()!;
      expect(isOpen(root)).toBe(true);
      expect(root.getAttribute("role")).toBe(spec.a11y.role);
      expect(root).toHaveAccessibleName("Delete this project?");
      expect(root).toHaveAccessibleDescription("Its files and history are removed for everyone.");
    });

    test.runIf(scripted)("exposes every documented data attribute while open", async () => {
      const { dialog } = await mount({ defaultOpen: true });
      for (const attribute of spec.dataAttributes)
        expect(dialog()!.hasAttribute(attribute)).toBe(true);
    });

    test("sits in the center of the viewport", async () => {
      const { dialog } = await mount({ defaultOpen: true });
      await animationsDone();
      const { left, right, top, bottom } = dialog()!.getBoundingClientRect();
      expect(left).toBeCloseTo(document.documentElement.clientWidth - right, 0);
      expect(top).toBeCloseTo(document.documentElement.clientHeight - bottom, 0);
      expect(top).toBeGreaterThan(document.documentElement.clientHeight / 4);
    });

    test("keeps the question and its answers in view while long content scrolls", async () => {
      await page.viewport(1280, 800);
      await mount({ defaultOpen: true });
      const root = document.querySelector<HTMLElement>(".culmen-alert-dialog")!;
      await animationsDone();
      const content = document.createElement("div");
      content.innerHTML =
        '<div style="block-size: 100rem"></div><input aria-label="Name" /><div style="block-size: 100rem"></div>';
      root.querySelector(".culmen-alert-dialog__description")!.after(content);
      const pinned = ["title", "actions"].map((part) =>
        root.querySelector(`.culmen-alert-dialog__${part}`)!,
      );
      root.scrollTop = root.scrollHeight / 2;
      for (const part of pinned) expect(visibleIn(part, root)).toBe(true);
      const { top, bottom } = root.getBoundingClientRect();
      expect(pinned[0]!.getBoundingClientRect().top - top).toBeLessThanOrEqual(1);
      expect(bottom - pinned[1]!.getBoundingClientRect().bottom).toBeLessThanOrEqual(1);
      root.scrollTop = 0;
      content.querySelector("input")!.focus();
      const field = content.querySelector("input")!.getBoundingClientRect();
      for (const part of pinned) {
        const box = part.getBoundingClientRect();
        expect(field.top >= box.bottom || field.bottom <= box.top).toBe(true);
      }
    });

    test("defines every documented CSS variable", async () => {
      const { dialog } = await mount({ defaultOpen: true });
      const style = getComputedStyle(dialog()!);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the alert dialog", async () => {
      const { dialog } = await mount({ class: "app-delete", defaultOpen: true });
      expect(dialog()!.classList).toContain("app-delete");
    });
  });

  describe("AlertDialog behavior", () => {
    test("opens from its trigger and closes with an answer", async () => {
      const { trigger, dialog } = await mount();
      await userEvent.click(trigger);
      await expect.poll(() => isOpen(dialog())).toBe(true);
      await userEvent.click(dialog()!.querySelector(".culmen-alert-dialog__actions button")!);
      await expect.poll(() => isOpen(dialog())).toBe(false);
    });

    test("stays open when the page behind it is pressed", async () => {
      const { dialog } = await mount({ defaultOpen: true });
      await userEvent.click(document.documentElement, {
        position: { x: 4, y: innerHeight - 4 },
        force: true,
      });
      await settle();
      expect(isOpen(dialog())).toBe(true);
    });

    test.runIf(scripted)(
      "moves focus inside, closes on Escape and returns focus to the trigger",
      async () => {
        const { trigger, dialog } = await mount();
        trigger.focus();
        await userEvent.keyboard("{Enter}");
        await expect.poll(() => isOpen(dialog())).toBe(true);
        expect(dialog()!.contains(document.activeElement)).toBe(true);
        await userEvent.keyboard("{Tab}{Tab}");
        expect(dialog()!.contains(document.activeElement)).toBe(true);
        await userEvent.keyboard("{Escape}");
        await expect.poll(() => isOpen(dialog())).toBe(false);
        expect(document.activeElement).toBe(trigger);
      },
    );
  });

  describe("AlertDialog in forced colors", () => {
    test.runIf(server.browser === "chromium")("keeps a visible boundary", async () => {
      await commands.emulateForcedColors(true);
      try {
        const { dialog } = await mount({ defaultOpen: true });
        const style = getComputedStyle(dialog()!);
        expect(style.borderTopStyle).toBe("solid");
        expect(Number.parseFloat(style.borderTopWidth)).toBeGreaterThanOrEqual(1);
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });
}
