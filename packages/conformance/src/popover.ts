import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/popover";
import { propCases, type SpecProps } from "@culmen/core";
import { renderMarkup } from "./markup.ts";
import { button, expectNoAxeViolations, isOpen, settle, shape } from "./overlay.ts";
import { afterEach, beforeAll, describe, expect, test } from "vitest";
import { commands, page, server, userEvent } from "vitest/browser";

export interface PopoverContract extends SpecProps<typeof spec> {
  class?: string;
  title: string;
  description: string;
  titleId?: string;
  descriptionId?: string;
  defaultOpen?: boolean;
}

export type Render = (props: PopoverContract, container: HTMLElement) => () => void;

export const renderPopoverMarkup: Render = (props, container) => {
  const { defaultOpen, ...given } = props;
  const dispose = renderMarkup(spec)(given, container);
  const root = container.querySelector<HTMLElement>(".culmen-popover")!;
  root.append(button("Done", { popovertarget: root.id, popovertargetaction: "hide" }));
  container.prepend(button("Filters", { popovertarget: root.id }));
  if (defaultOpen) root.showPopover();
  return () => {
    dispose();
    container.replaceChildren();
  };
};

export function describePopover(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  beforeAll(() => page.viewport(1280, 800));

  const mount = async (props: Partial<PopoverContract> = {}) => {
    const host = document.createElement("div");
    host.style.padding = "16rem 24rem";
    document.body.append(host);
    disposers.push(
      render({ title: "Filters", description: "Show only open issues.", ...props }, host),
    );
    await settle();
    return {
      trigger: host.querySelector<HTMLButtonElement>("button")!,
      popover: () => document.querySelector<HTMLElement>(".culmen-popover"),
    };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const cases = propCases(spec).map((props) => [JSON.stringify(props), props] as const);

  describe.each(["light", "dark"])("Popover in %s mode", (mode) => {
    test.each(cases)("%s passes axe while open", async (_, props) => {
      document.body.dataset.mode = mode;
      await mount({ ...props, defaultOpen: true });
      await expectNoAxeViolations();
    });
  });

  describe("Popover spec conformance", () => {
    test.each(cases)("renders the markup in the spec with %s", async (_, props) => {
      const { popover } = await mount({ ...props, defaultOpen: true });
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({ ...props, title: "", description: "" }, expected));
      expect(shape(popover()!, spec)).toEqual(shape(expected.firstElementChild!, spec));
    });

    test("shows the open popover in the top layer, named by its title", async () => {
      const { popover } = await mount({ defaultOpen: true });
      expect(isOpen(popover())).toBe(true);
      expect(popover()!.getAttribute("role")).toBe(spec.a11y.role);
      expect(popover()).toHaveAccessibleName("Filters");
    });

    test.runIf(scripted)("exposes every documented data attribute while open", async () => {
      const { popover } = await mount({ defaultOpen: true });
      for (const attribute of spec.dataAttributes)
        expect(popover()!.hasAttribute(attribute)).toBe(true);
    });

    test.runIf(scripted)("opens on the requested side of its trigger", async () => {
      const { trigger, popover } = await mount({ side: "top", defaultOpen: true });
      await expect
        .poll(() => popover()!.getBoundingClientRect().bottom)
        .toBeLessThanOrEqual(trigger.getBoundingClientRect().top);
    });

    test("defines every documented CSS variable", async () => {
      const { popover } = await mount({ defaultOpen: true });
      const style = getComputedStyle(popover()!);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test.runIf(scripted)(
      "is still named and described by parts with an id of their own",
      async () => {
        await mount({ titleId: "app-title", descriptionId: "app-description", defaultOpen: true });
        const root = document.querySelector<HTMLElement>(".culmen-popover")!;
        const title = root.querySelector<HTMLElement>("#app-title")!;
        expect(title.dataset["testid"]).toBe("title");
        await expect.poll(() => root.getAttribute("aria-labelledby")).toBe("app-title");
        expect(root).toHaveAccessibleName(title.textContent);
        expect(root).toHaveAccessibleDescription(
          root.querySelector("#app-description")!.textContent,
        );
      },
    );

    test("forwards class to the popover", async () => {
      const { popover } = await mount({ class: "app-filters", defaultOpen: true });
      expect(popover()!.classList).toContain("app-filters");
    });
  });

  describe("Popover behavior", () => {
    test("opens from its trigger and closes with its close button", async () => {
      const { trigger, popover } = await mount();
      await userEvent.click(trigger);
      await expect.poll(() => isOpen(popover())).toBe(true);
      await userEvent.click(popover()!.querySelector("button")!);
      await expect.poll(() => isOpen(popover())).toBe(false);
    });

    test("closes on Escape and returns focus to the trigger", async () => {
      const { trigger, popover } = await mount();
      trigger.focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => isOpen(popover())).toBe(true);
      popover()!.querySelector("button")!.focus();
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => isOpen(popover())).toBe(false);
      expect(document.activeElement).toBe(trigger);
    });

    test("closes on a press outside", async () => {
      const { trigger, popover } = await mount();
      await userEvent.click(trigger);
      await expect.poll(() => isOpen(popover())).toBe(true);
      await userEvent.click(document.body, { position: { x: 1, y: 1 } });
      await expect.poll(() => isOpen(popover())).toBe(false);
    });
  });

  describe("Popover in forced colors", () => {
    test.runIf(server.browser === "chromium")("keeps a visible boundary", async () => {
      await commands.emulateForcedColors(true);
      try {
        const { popover } = await mount({ defaultOpen: true });
        const style = getComputedStyle(popover()!);
        expect(style.borderTopStyle).toBe("solid");
        expect(Number.parseFloat(style.borderTopWidth)).toBeGreaterThanOrEqual(1);
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });
}
