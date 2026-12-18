import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/tooltip";
import { propCases, type SpecProps } from "@culmen/core";
import { renderMarkup } from "./markup.ts";
import { button, expectNoAxeViolations, isOpen, settle, shape } from "./overlay.ts";
import { afterEach, beforeAll, describe, expect, test } from "vitest";
import { commands, page, server, userEvent } from "vitest/browser";

export interface TooltipContract extends SpecProps<typeof spec> {
  class?: string;
  children: string;
  defaultOpen?: boolean;
}

export type Render = (props: TooltipContract, container: HTMLElement) => () => void;

export const renderTooltipMarkup: Render = (props, container) => {
  const { defaultOpen, ...given } = props;
  const dispose = renderMarkup(spec)(given, container);
  const root = container.querySelector<HTMLElement>(".culmen-tooltip")!;
  container.prepend(button("Save", { "aria-describedby": root.id }));
  if (defaultOpen) root.showPopover();
  return () => {
    dispose();
    container.replaceChildren();
  };
};

export function describeTooltip(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  beforeAll(() => page.viewport(1280, 800));

  const mount = async (props: Partial<TooltipContract> = {}) => {
    const host = document.createElement("main");
    host.style.padding = "16rem 24rem";
    document.body.append(host);
    disposers.push(render({ children: "Save your changes to the draft", ...props }, host));
    await settle();
    return {
      trigger: host.querySelector<HTMLButtonElement>("button")!,
      tooltip: () => document.querySelector<HTMLElement>(".culmen-tooltip"),
    };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const cases = propCases(spec).map((props) => [JSON.stringify(props), props] as const);

  describe.each(["light", "dark"])("Tooltip in %s mode", (mode) => {
    test.each(cases)("%s passes axe while open", async (_, props) => {
      document.body.dataset.mode = mode;
      await mount({ ...props, defaultOpen: true });
      await expectNoAxeViolations();
    });
  });

  describe("Tooltip spec conformance", () => {
    test.each(cases)("renders the markup in the spec with %s", async (_, props) => {
      const { tooltip } = await mount({ ...props, defaultOpen: true });
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({ ...props, children: "" }, expected));
      expect(shape(tooltip()!, spec)).toEqual(shape(expected.firstElementChild!, spec));
    });

    test("shows the open tooltip in the top layer and describes its trigger", async () => {
      const { trigger, tooltip } = await mount({ defaultOpen: true });
      expect(isOpen(tooltip())).toBe(true);
      expect(tooltip()!.getAttribute("role")).toBe(spec.a11y.role);
      expect(trigger).toHaveAccessibleName("Save");
      expect(trigger).toHaveAccessibleDescription("Save your changes to the draft");
    });

    test.runIf(scripted)("exposes every documented data attribute while open", async () => {
      const { tooltip } = await mount({ defaultOpen: true });
      for (const attribute of spec.dataAttributes)
        expect(tooltip()!.hasAttribute(attribute)).toBe(true);
    });

    test.runIf(scripted)("opens on the requested side of its trigger", async () => {
      const { trigger, tooltip } = await mount({ side: "bottom", defaultOpen: true });
      await expect
        .poll(() => tooltip()!.getBoundingClientRect().top)
        .toBeGreaterThanOrEqual(trigger.getBoundingClientRect().bottom);
    });

    test("defines every documented CSS variable", async () => {
      const { tooltip } = await mount({ defaultOpen: true });
      const style = getComputedStyle(tooltip()!);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the tooltip", async () => {
      const { tooltip } = await mount({ class: "app-hint", defaultOpen: true });
      expect(tooltip()!.classList).toContain("app-hint");
    });
  });

  describe.runIf(scripted)("Tooltip behavior", () => {
    test("opens on keyboard focus and closes on Escape, keeping focus", async () => {
      const { trigger, tooltip } = await mount();
      await userEvent.keyboard("{Tab}");
      expect(document.activeElement).toBe(trigger);
      await expect.poll(() => isOpen(tooltip())).toBe(true);
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => isOpen(tooltip())).toBe(false);
      expect(document.activeElement).toBe(trigger);
    });

    test("stays open while the pointer moves from the trigger onto the tooltip", async () => {
      const { trigger, tooltip } = await mount();
      await userEvent.hover(trigger);
      await expect.poll(() => isOpen(tooltip()), { timeout: 3000 }).toBe(true);
      await userEvent.hover(tooltip()!);
      await new Promise((resolve) => setTimeout(resolve, 500));
      expect(isOpen(tooltip())).toBe(true);
    });

    test("opens on hover and closes when the pointer leaves", async () => {
      const { trigger, tooltip } = await mount();
      await userEvent.hover(trigger);
      await expect.poll(() => isOpen(tooltip()), { timeout: 3000 }).toBe(true);
      await userEvent.unhover(trigger);
      await expect.poll(() => isOpen(tooltip()), { timeout: 3000 }).toBe(false);
    });
  });

  describe("Tooltip in forced colors", () => {
    test.runIf(server.browser === "chromium")("keeps a visible boundary", async () => {
      await commands.emulateForcedColors(true);
      try {
        const { tooltip } = await mount({ defaultOpen: true });
        const style = getComputedStyle(tooltip()!);
        expect(style.borderTopStyle).toBe("solid");
        expect(style.borderTopColor).not.toBe("rgba(0, 0, 0, 0)");
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });
}
