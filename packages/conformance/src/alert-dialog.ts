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
  expectBodyScrolls,
} from "./overlay.ts";
import { afterEach, describe, expect, test } from "vitest";
import { commands, page, server, userEvent } from "vitest/browser";

export interface AlertDialogContract {
  class?: string;
  title: string;
  description: string;
  titleId?: string;
  descriptionId?: string;
  text?: string;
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

    test("scrolls only its body, between the title and the actions", async () => {
      await page.viewport(1280, 800);
      await mount({ defaultOpen: true });
      const root = document.querySelector<HTMLElement>(".culmen-alert-dialog")!;
      const body = document.createElement("div");
      body.className = "culmen-alert-dialog__body";
      root.querySelector(".culmen-alert-dialog__actions")!.before(body);
      await animationsDone();
      await expectBodyScrolls(
        root,
        body,
        ["title", "actions"].map((part) => root.querySelector(`.culmen-alert-dialog__${part}`)!),
      );
    });

    test("has the large corners of a card", async () => {
      const { dialog } = await mount({ defaultOpen: true });
      const card = document.createElement("div");
      card.style.borderRadius = "calc(2 * var(--culmen-radius-control))";
      document.body.append(card);
      expect(getComputedStyle(dialog()!).borderRadius).toBe(getComputedStyle(card).borderRadius);
    });

    test("defines every documented CSS variable", async () => {
      const { dialog } = await mount({ defaultOpen: true });
      const style = getComputedStyle(dialog()!);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test.runIf(scripted)(
      "is still named and described by parts with an id of their own",
      async () => {
        await mount({ titleId: "app-title", descriptionId: "app-description", defaultOpen: true });
        const root = document.querySelector<HTMLElement>(".culmen-alert-dialog")!;
        const title = root.querySelector<HTMLElement>("#app-title")!;
        expect(title.dataset["testid"]).toBe("title");
        await expect.poll(() => root.getAttribute("aria-labelledby")).toBe("app-title");
        expect(root).toHaveAccessibleName(title.textContent);
        expect(root).toHaveAccessibleDescription(
          root.querySelector("#app-description")!.textContent,
        );
      },
    );

    test("forwards class to the alert dialog", async () => {
      const { dialog } = await mount({ class: "app-delete", defaultOpen: true });
      expect(dialog()!.classList).toContain("app-delete");
    });
  });

  describe("AlertDialog behavior", () => {
    test.runIf(scripted)("lets a keyboard scroll its long text", async () => {
      await page.viewport(1280, 800);
      const { trigger, dialog } = await mount({ text: "A long line of terms. ".repeat(400) });
      trigger.focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => isOpen(dialog())).toBe(true);
      const body = dialog()!.querySelector<HTMLElement>(".culmen-alert-dialog__body")!;
      await expect.poll(() => body.tabIndex).toBe(0);
      for (let step = 0; step < 4 && document.activeElement !== body; step++)
        await userEvent.keyboard("{Tab}");
      await userEvent.keyboard("{PageDown}");
      await expect.poll(() => body.scrollTop).toBeGreaterThan(100);
      await expectNoAxeViolations();
    });

    test("opens from its trigger and closes with an answer", async () => {
      const { trigger, dialog } = await mount();
      await userEvent.click(trigger);
      await expect.poll(() => isOpen(dialog())).toBe(true);
      await userEvent.click(dialog()!.querySelector(".culmen-alert-dialog__actions button")!);
      await expect.poll(() => isOpen(dialog())).toBe(false);
    });

    test("is not answered by the Enter that opened it from a field", async () => {
      const { trigger, dialog } = await mount();
      const field = document.createElement("input");
      field.setAttribute("aria-label", "Date");
      field.addEventListener("keydown", ({ key }) => key === "Enter" && trigger.click());
      trigger.before(field);
      field.focus();
      await userEvent.keyboard("{Enter}");
      await settle();
      expect(isOpen(dialog())).toBe(true);
      await userEvent.keyboard("{Enter}");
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
