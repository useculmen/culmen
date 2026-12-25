import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/dialog";
import { propCases, type SpecProps } from "@culmen/core";
import { renderMarkup } from "./markup.ts";
import {
  animationsDone,
  button,
  expectNoAxeViolations,
  isOpen,
  settle,
  shape,
  expectBodyScrolls,
  tallContent,
  visibleIn,
} from "./overlay.ts";
import { afterEach, describe, expect, test } from "vitest";
import { commands, page, server, userEvent } from "vitest/browser";

export interface DialogContract extends SpecProps<typeof spec> {
  class?: string;
  title: string;
  description: string;
  titleId?: string;
  descriptionId?: string;
  text?: string;
  defaultOpen?: boolean;
}

export type Render = (props: DialogContract, container: HTMLElement) => () => void;

export const renderDialogMarkup: Render = (props, container) => {
  const { defaultOpen, ...given } = props;
  const dispose = renderMarkup(spec)(given, container);
  const root = container.querySelector<HTMLElement>(".culmen-dialog")!;
  root
    .querySelector(".culmen-dialog__actions")!
    .append(button("Close", { popovertarget: root.id, popovertargetaction: "hide" }));
  const dismiss = root.querySelector(".culmen-dialog__dismiss")!;
  dismiss.setAttribute("popovertarget", root.id);
  dismiss.setAttribute("popovertargetaction", "hide");
  container.prepend(button("Open", { popovertarget: root.id }));
  if (defaultOpen) root.showPopover();
  return () => {
    dispose();
    container.replaceChildren();
  };
};

export function describeDialog(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = async (props: Partial<DialogContract> = {}) => {
    const host = document.createElement("div");
    document.body.append(host);
    disposers.push(
      render(
        { title: "Share link", description: "Anyone with the link can view.", ...props },
        host,
      ),
    );
    await settle();
    return {
      trigger: host.querySelector<HTMLButtonElement>("button")!,
      dialog: () => document.querySelector<HTMLElement>(".culmen-dialog"),
    };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("Dialog in %s mode", (mode) => {
    test.each(propCases(spec).map((props) => [JSON.stringify(props), props] as const))(
      "%s passes axe while open",
      async (_, props) => {
        document.body.dataset.mode = mode;
        await mount({ ...props, defaultOpen: true });
        await expectNoAxeViolations();
      },
    );
  });

  describe("Dialog spec conformance", () => {
    test.each(propCases(spec).map((props) => [JSON.stringify(props), props] as const))(
      "renders the markup in the spec with %s",
      async (_, props) => {
        const { dialog } = await mount({ ...props, defaultOpen: true });
        const expected = document.createElement("div");
        disposers.push(renderMarkup(spec)({ ...props, title: "", description: "" }, expected));
        expect(shape(dialog()!, spec)).toEqual(shape(expected.firstElementChild!, spec));
      },
    );

    test("shows the open dialog in the top layer with its documented attributes", async () => {
      const { dialog } = await mount({ defaultOpen: true });
      const root = dialog()!;
      expect(isOpen(root)).toBe(true);
      expect(root.dataset.size).toBe(spec.props.size.default);
      expect(root.getAttribute("role")).toBe(spec.a11y.role);
      expect(root).toHaveAccessibleName("Share link");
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
      const root = document.querySelector<HTMLElement>(".culmen-dialog")!;
      const body = root.querySelector<HTMLElement>(".culmen-dialog__body")!;
      await animationsDone();
      await expectBodyScrolls(
        root,
        body,
        ["title", "actions", "dismiss"].map((part) =>
          root.querySelector(`.culmen-dialog__${part}`)!,
        ),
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
        const root = document.querySelector<HTMLElement>(".culmen-dialog")!;
        const title = root.querySelector<HTMLElement>("#app-title")!;
        expect(title.dataset["testid"]).toBe("title");
        await expect.poll(() => root.getAttribute("aria-labelledby")).toBe("app-title");
        expect(root).toHaveAccessibleName(title.textContent);
        expect(root).toHaveAccessibleDescription(
          root.querySelector("#app-description")!.textContent,
        );
      },
    );

    test("forwards class to the dialog", async () => {
      const { dialog } = await mount({ class: "app-share", defaultOpen: true });
      expect(dialog()!.classList).toContain("app-share");
    });
  });

  describe("Dialog behavior", () => {
    test.runIf(scripted)("lets a keyboard scroll its long text", async () => {
      await page.viewport(1280, 800);
      const { trigger, dialog } = await mount({ text: "A long line of terms. ".repeat(400) });
      trigger.focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => isOpen(dialog())).toBe(true);
      const body = dialog()!.querySelector<HTMLElement>(".culmen-dialog__body")!;
      await expect.poll(() => body.tabIndex).toBe(0);
      for (let step = 0; step < 4 && document.activeElement !== body; step++)
        await userEvent.keyboard("{Tab}");
      await userEvent.keyboard("{PageDown}");
      await expect.poll(() => body.scrollTop).toBeGreaterThan(100);
      await expectNoAxeViolations();
    });

    test.runIf(scripted)("shows the field that the focus wraps around to", async () => {
      await page.viewport(1280, 800);
      const { trigger, dialog } = await mount({ text: "Terms" });
      await userEvent.click(trigger);
      await expect.poll(() => isOpen(dialog())).toBe(true);
      const body = dialog()!.querySelector<HTMLElement>(".culmen-dialog__body")!;
      const content = tallContent();
      body.append(content);
      body.scrollTop = body.scrollHeight;
      dialog()!.querySelector<HTMLElement>(".culmen-dialog__dismiss")!.focus();
      await userEvent.keyboard("{Tab}");
      const field = content.querySelector("input")!;
      expect(document.activeElement).toBe(field);
      await expect.poll(() => visibleIn(field, body)).toBe(true);
    });

    test.runIf(scripted)("moves the focus past text that fits, also in a small page", async () => {
      await page.viewport(1280, 800);
      const { trigger, dialog } = await mount({ text: "A short line of terms. ".repeat(20) });
      trigger.parentElement!.style.blockSize = "12rem";
      trigger.focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => dialog()!.contains(document.activeElement)).toBe(true);
      expect(document.activeElement!.matches("button")).toBe(true);
    });

    test("opens from its trigger and closes with its close button", async () => {
      const { trigger, dialog } = await mount();
      await userEvent.click(trigger);
      await expect.poll(() => isOpen(dialog())).toBe(true);
      await userEvent.click(dialog()!.querySelector(".culmen-dialog__actions button")!);
      await expect.poll(() => isOpen(dialog())).toBe(false);
    });

    test("closes with the named close button in its corner", async () => {
      const { trigger, dialog } = await mount();
      await userEvent.click(trigger);
      await expect.poll(() => isOpen(dialog())).toBe(true);
      const dismiss = dialog()!.querySelector(".culmen-dialog__dismiss")!;
      expect(dismiss).toHaveAccessibleName("Close");
      await userEvent.click(dismiss);
      await expect.poll(() => isOpen(dialog())).toBe(false);
    });

    test.runIf(scripted)("starts focus on the content, not the close button", async () => {
      const { trigger, dialog } = await mount();
      await userEvent.click(trigger);
      await expect
        .poll(() => document.activeElement?.closest(".culmen-dialog__actions"))
        .toBeTruthy();
      expect(dialog()!.contains(document.activeElement)).toBe(true);
    });

    test.runIf(scripted)(
      "moves focus inside, closes on Escape and returns focus to the trigger",
      async () => {
        const { trigger, dialog } = await mount();
        trigger.focus();
        await userEvent.keyboard("{Enter}");
        await expect.poll(() => isOpen(dialog())).toBe(true);
        expect(dialog()!.contains(document.activeElement)).toBe(true);
        await userEvent.keyboard("{Tab}");
        expect(dialog()!.contains(document.activeElement)).toBe(true);
        await userEvent.keyboard("{Escape}");
        await expect.poll(() => isOpen(dialog())).toBe(false);
        expect(document.activeElement).toBe(trigger);
      },
    );
  });

  describe("Dialog in forced colors", () => {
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
