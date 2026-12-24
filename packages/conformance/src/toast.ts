import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/toast";
import { propCases, toastIcons, type SpecProps } from "@culmen/core";
import { drawnIcon, renderMarkup } from "./markup.ts";
import { animationsDone, button, expectNoAxeViolations, settle, shape } from "./overlay.ts";
import { afterEach, beforeAll, describe, expect, test, vi } from "vitest";
import { commands, page, server, userEvent } from "vitest/browser";

export interface ToastContract extends SpecProps<typeof spec> {
  class?: string;
  title: string;
  description: string;
  action?: { label: string; onAction: () => void };
  count?: number;
  duration?: number;
  toastDuration?: number;
}

export type Render = (props: ToastContract, container: HTMLElement) => () => void;

export const renderToastMarkup: Render = (props, container) => {
  const { action, count: _, duration: __, toastDuration: ___, ...given } = props;
  const dispose = renderMarkup(spec)(given, container);
  const root = container.querySelector<HTMLElement>(".culmen-toast-region")!;
  const toast = root.querySelector(".culmen-toast")!;
  toast.querySelector("use")!.setAttribute("href", `#${toastIcons[props.type ?? "default"].name}`);
  if (action) {
    const actionButton = button(action.label, { "data-variant": "outline", "data-size": "sm" });
    actionButton.addEventListener("click", action.onAction);
    toast.append(actionButton);
  }
  toast.append(closeButton());
  root.showPopover();
  return () => {
    dispose();
    container.replaceChildren();
  };
};

const closeButton = () => {
  const template = document.createElement("template");
  template.innerHTML =
    '<button type="button" class="culmen-button culmen-icon-button" aria-label="Dismiss" data-variant="ghost" data-size="sm"><span class="culmen-button__label"><svg class="culmen-icon" data-size="sm" aria-hidden="true"><use href="#close"></use></svg></span></button>';
  return template.content.firstElementChild!;
};

const wait = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));

const toasts = () => [...document.querySelectorAll<HTMLElement>(".culmen-toast")];

const overlapping = () => {
  const rects = toasts().map((toast) => toast.getBoundingClientRect());
  return rects.some((a, index) =>
    rects.slice(index + 1).some((b) => a.top < b.bottom - 1 && b.top < a.bottom - 1),
  );
};

export function describeToast(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  beforeAll(() => page.viewport(1280, 800));

  const mount = async (props: Partial<ToastContract> = {}) => {
    const host = document.createElement("main");
    document.body.append(host);
    disposers.push(
      render({ title: "Message sent", description: "Delivered to 3 people.", ...props }, host),
    );
    await settle();
    return {
      region: () => document.querySelector<HTMLElement>(".culmen-toast-region"),
      toast: () => document.querySelector<HTMLElement>(".culmen-toast"),
    };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const cases = propCases(spec).map((props) => [JSON.stringify(props), props] as const);

  describe.each(["light", "dark"])("Toast in %s mode", (mode) => {
    test.each(cases)("%s passes axe while shown", async (_, props) => {
      document.body.dataset.mode = mode;
      await mount({ ...props, action: { label: "Undo", onAction: () => {} } });
      await expect.poll(() => document.querySelector(".culmen-toast")).not.toBeNull();
      await expectNoAxeViolations();
    });
  });

  describe("Toast spec conformance", () => {
    test.each(cases)("renders the markup in the spec with %s", async (_, props) => {
      await commands.movePointerAway();
      const { region } = await mount(props);
      await expect.poll(() => document.querySelector(".culmen-toast")).not.toBeNull();
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({ ...props, title: "", description: "" }, expected));
      expect(shape(region()!, spec)).toEqual(shape(expected.firstElementChild!, spec));
    });

    test("shows a named region whose toast is named by its title and described by its description", async () => {
      const { region, toast } = await mount();
      await expect.poll(toast).not.toBeNull();
      expect(region()).toHaveAccessibleName("Notifications");
      expect(toast()).toHaveAccessibleName("Message sent");
      expect(toast()).toHaveAccessibleDescription("Delivered to 3 people.");
    });

    test.each([
      ["bottom", "end"],
      ["top", "start"],
    ] as const)("places the toast at the %s %s corner of the viewport", async (side, align) => {
      const { toast } = await mount({ side, align });
      await expect.poll(toast).not.toBeNull();
      const box = toast()!.getBoundingClientRect();
      const edge = side === "bottom" ? innerHeight - box.bottom : box.top;
      const inline = align === "end" ? innerWidth - box.right : box.left;
      expect(edge).toBeLessThanOrEqual(32);
      expect(inline).toBeLessThanOrEqual(32);
    });

    test("keeps clear of what the app has at the bottom of the screen", async () => {
      const { region, toast } = await mount();
      await expect.poll(toast).not.toBeNull();
      const box = document.body.appendChild(document.createElement("div"));
      box.style.cssText =
        "position: fixed; inset: auto 0 0; block-size: 120px; anchor-name: --prompt";
      for (const inset of ["120px", "anchor-size(--prompt block)"]) {
        region()!.style.setProperty("--culmen-toast-inset", inset);
        await animationsDone();
        expect(toast()!.getBoundingClientRect().bottom).toBeLessThanOrEqual(innerHeight - 120);
      }
    });

    test.runIf(scripted)("exposes every documented data attribute", async () => {
      const { region } = await mount();
      for (const attribute of spec.dataAttributes)
        expect(region()!.hasAttribute(attribute)).toBe(true);
    });

    test("defines every documented CSS variable", async () => {
      const { region } = await mount();
      const style = getComputedStyle(region()!);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the region", async () => {
      const { region } = await mount({ class: "app-notices" });
      expect(region()!.classList).toContain("app-notices");
    });
  });

  describe("Toast icons", () => {
    test.each(spec.props.type.type)("leads a %s toast with its status icon", async (type) => {
      const { toast } = await mount({ type });
      await expect.poll(toast).not.toBeNull();
      const icon = toast()!.querySelector(":scope > .culmen-toast__icon")!;
      expect(drawnIcon(icon)).toBe(toastIcons[type].name);
      expect(icon).toHaveAttribute("aria-hidden", "true");
      const title = toast()!.querySelector(".culmen-toast__title")!.getBoundingClientRect();
      expect(icon.getBoundingClientRect().right).toBeLessThan(title.left);
    });

    test("closes with an icon button that keeps its name", async () => {
      const { toast } = await mount();
      await expect.poll(toast).not.toBeNull();
      const close = toast()!.querySelector<HTMLElement>("[aria-label='Dismiss']")!;
      expect(close.classList).toContain("culmen-icon-button");
      expect(drawnIcon(close)).toBe("close");
      expect(close.textContent).toBe("");
      const { width, height } = close.getBoundingClientRect();
      expect(width).toBeCloseTo(height, 0);
    });
  });

  describe.runIf(scripted)("Toast timing", () => {
    const undo = { label: "Undo", onAction: () => {} };

    test.each(["default", "success", "warning", "info"] as const)(
      "dismisses a %s toast after its time",
      async (type) => {
        const { toast } = await mount({ type, toastDuration: 100 });
        await expect.poll(toast).toBeNull();
      },
    );

    test.each([
      ["an error toast", { type: "error" }],
      ["a toast with an action", { action: undo }],
      ["a success toast with an action", { type: "success", action: undo }],
    ] as const)("keeps %s until it is dismissed", async (_, props) => {
      const { toast } = await mount({ ...props, toastDuration: 100 });
      await expect.poll(toast).not.toBeNull();
      await wait(400);
      expect(toast()).not.toBeNull();
    });

    test("lets a duration given for a toast win", async () => {
      const { toast } = await mount({ type: "error", toastDuration: 10_000, duration: 100 });
      await expect.poll(toast).toBeNull();
    });
  });

  describe("Toast behavior", () => {
    test("runs its action when pressed", async () => {
      const onAction = vi.fn();
      const { toast } = await mount({ action: { label: "Undo", onAction } });
      await expect.poll(toast).not.toBeNull();
      await userEvent.click(toast()!.querySelector<HTMLElement>("button")!);
      expect(onAction).toHaveBeenCalledOnce();
    });

    test.runIf(scripted)("goes away when dismissed", async () => {
      const { toast } = await mount();
      await expect.poll(toast).not.toBeNull();
      await userEvent.click(toast()!.querySelector<HTMLElement>("[aria-label='Dismiss']")!);
      await expect.poll(toast).toBeNull();
    });
  });

  describe.runIf(scripted)("Toast stack", () => {
    test("stacks newer toasts in front of older ones", async () => {
      await mount({ count: 3 });
      await expect.poll(() => toasts().length).toBe(3);
      await expect.poll(overlapping).toBe(true);
      const front = document.querySelector<HTMLElement>(".culmen-toast[data-front]")!;
      const { left, top, width, height } = front.getBoundingClientRect();
      expect(front.contains(document.elementFromPoint(left + width / 2, top + height / 2))).toBe(
        true,
      );
    });

    test("expands into a list while the pointer is on it", async () => {
      const { region } = await mount({ count: 3 });
      await expect.poll(() => toasts().length).toBe(3);
      await userEvent.hover(document.querySelector<HTMLElement>(".culmen-toast[data-front]")!);
      await expect.poll(() => region()!.hasAttribute("data-expanded")).toBe(true);
      await expect.poll(overlapping).toBe(false);
    });
  });

  describe("Toast in forced colors", () => {
    test.runIf(server.browser === "chromium")("keeps a visible boundary", async () => {
      await commands.emulateForcedColors(true);
      try {
        const { toast } = await mount();
        await expect.poll(toast).not.toBeNull();
        const style = getComputedStyle(toast()!);
        expect(style.borderTopStyle).toBe("solid");
        expect(Number.parseFloat(style.borderTopWidth)).toBeGreaterThanOrEqual(1);
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });
}
