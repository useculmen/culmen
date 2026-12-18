import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/hover-card";
import { propCases, type SpecProps } from "@culmen/core";
import { renderMarkup } from "./markup.ts";
import { expectNoAxeViolations, isOpen, settle, shape } from "./overlay.ts";
import { afterEach, beforeAll, describe, expect, test } from "vitest";
import { commands, page, server, userEvent } from "vitest/browser";

export interface HoverCardContract extends SpecProps<typeof spec> {
  class?: string;
  children: string;
  defaultOpen?: boolean;
}

export type Render = (props: HoverCardContract, container: HTMLElement) => () => void;

export const renderHoverCardMarkup: Render = (props, container) => {
  const { defaultOpen, ...given } = props;
  const dispose = renderMarkup(spec)(given, container);
  const link = document.createElement("a");
  link.href = "#ada";
  link.textContent = "@ada";
  container.prepend(link);
  if (defaultOpen) container.querySelector<HTMLElement>(".culmen-hover-card")!.showPopover();
  return () => {
    dispose();
    container.replaceChildren();
  };
};

const card = () => document.querySelector<HTMLElement>(".culmen-hover-card");

export function describeHoverCard(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  beforeAll(() => page.viewport(1280, 800));

  const mount = async (props: Partial<HoverCardContract> = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "padding: 16rem 24rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ children: "Ada Lovelace, maintainer", ...props }, host));
    await settle();
    const link = host.querySelector<HTMLAnchorElement>("a")!;
    link.style.color = "var(--culmen-color-fg-default)";
    return link;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const cases = propCases(spec).map((props) => [JSON.stringify(props), props] as const);

  describe.each(["light", "dark"])("HoverCard in %s mode", (mode) => {
    test.each(cases)("%s passes axe while open", async (_, props) => {
      document.body.dataset.mode = mode;
      await mount({ ...props, defaultOpen: true });
      await expectNoAxeViolations();
    });
  });

  describe("HoverCard spec conformance", () => {
    test.each(cases)("renders the markup in the spec with %s", async (_, props) => {
      await mount({ ...props, defaultOpen: true });
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({ ...props, children: "" }, expected));
      expect(shape(card()!, spec)).toEqual(shape(expected.firstElementChild!, spec));
    });

    test("shows the open card in the top layer with its content", async () => {
      await mount({ defaultOpen: true });
      expect(isOpen(card())).toBe(true);
      expect(card()).toHaveTextContent("Ada Lovelace, maintainer");
    });

    test.runIf(scripted)("exposes every documented data attribute while open", async () => {
      await mount({ defaultOpen: true });
      for (const attribute of spec.dataAttributes)
        expect(card()!.hasAttribute(attribute)).toBe(true);
    });

    test.runIf(scripted)("opens on the requested side of its link", async () => {
      const link = await mount({ side: "top", defaultOpen: true });
      await expect
        .poll(() => card()!.getBoundingClientRect().bottom)
        .toBeLessThanOrEqual(link.getBoundingClientRect().top);
    });

    test("defines every documented CSS variable", async () => {
      await mount({ defaultOpen: true });
      const style = getComputedStyle(card()!);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the card", async () => {
      await mount({ class: "app-profile", defaultOpen: true });
      expect(card()!.classList).toContain("app-profile");
    });
  });

  describe.runIf(scripted)("HoverCard behavior", () => {
    test("opens on hover and stays open while the pointer moves onto the card", async () => {
      const link = await mount();
      await userEvent.hover(link);
      await expect.poll(() => isOpen(card()), { timeout: 3000 }).toBe(true);
      await userEvent.hover(card()!);
      await new Promise((resolve) => setTimeout(resolve, 600));
      expect(isOpen(card())).toBe(true);
      await userEvent.unhover(card()!);
      await expect.poll(() => isOpen(card()), { timeout: 3000 }).toBe(false);
    });

    test("opens on keyboard focus and closes on Escape with focus kept on the link", async () => {
      const link = await mount();
      await userEvent.keyboard("{Tab}");
      expect(document.activeElement).toBe(link);
      await expect.poll(() => isOpen(card()), { timeout: 3000 }).toBe(true);
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => isOpen(card())).toBe(false);
      expect(document.activeElement).toBe(link);
    });
  });

  describe("HoverCard in forced colors", () => {
    test.runIf(server.browser === "chromium")("keeps a visible boundary", async () => {
      await commands.emulateForcedColors(true);
      try {
        await mount({ defaultOpen: true });
        const style = getComputedStyle(card()!);
        expect(style.borderTopStyle).toBe("solid");
        expect(Number.parseFloat(style.borderTopWidth)).toBeGreaterThanOrEqual(1);
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });
}
