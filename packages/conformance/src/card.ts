import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/card";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";
import { commands, server } from "vitest/browser";

export const cardFixture = {
  title: "Team plan",
  description: "For groups of up to ten people.",
  content: "$24 a month for each seat.",
  footer: "Billed every year.",
};

export interface CardContract {
  class?: string;
}

export type Render = (props: CardContract, container: HTMLElement) => () => void;

export function describeCard(render: Render) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: CardContract = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 20rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render(props, host));
    return host.querySelector<HTMLElement>(".culmen-card")!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("Card in %s mode", (mode) => {
    test("passes axe", async () => {
      document.body.dataset.mode = mode;
      mount();
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });

    test("stands apart from the canvas", () => {
      document.body.dataset.mode = mode;
      const root = mount();
      expect(getComputedStyle(root).backgroundColor).not.toBe(
        getComputedStyle(root.parentElement!).backgroundColor,
      );
    });
  });

  describe("Card spec conformance", () => {
    test("renders the markup in the spec", () => {
      const rendered = mount();
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({}, expected));
      expect(structure(rendered)).toEqual(structure(expected.firstElementChild!));
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe("Card layout", () => {
    test("sets the title above a muted description", () => {
      const root = mount();
      const title = getComputedStyle(root.querySelector(".culmen-card__title")!);
      const description = getComputedStyle(root.querySelector(".culmen-card__description")!);
      expect(parseFloat(title.fontSize)).toBeGreaterThan(parseFloat(description.fontSize));
      expect(description.color).not.toBe(title.color);
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-plan" });
      expect(root.classList.contains("culmen-card")).toBe(true);
      expect(root.classList.contains("app-plan")).toBe(true);
    });
  });

  describe("Card in forced colors", () => {
    test.runIf(server.browser === "chromium")("keeps a visible border", async () => {
      await commands.emulateForcedColors(true);
      try {
        const style = getComputedStyle(mount());
        expect(style.borderTopStyle).toBe("solid");
        expect(style.borderTopWidth).toBe("1px");
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });
}
