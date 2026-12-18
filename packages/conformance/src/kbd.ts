import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/kbd";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";
import { commands, server } from "vitest/browser";

export interface KbdContract {
  class?: string;
  children: string;
}

export type Render = (props: KbdContract, container: HTMLElement) => () => void;

export function describeKbd(render: Render) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: Partial<KbdContract> = {}) => {
    const host = document.createElement("main");
    host.style.background = "var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ children: "K", ...props }, host));
    return host.querySelector<HTMLElement>(".culmen-kbd")!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("Kbd in %s mode", (mode) => {
    test("passes axe", async () => {
      document.body.dataset.mode = mode;
      mount();
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("Kbd spec conformance", () => {
    test("renders the markup in the spec", () => {
      const rendered = mount();
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({ children: "K" }, expected));
      expect(structure(rendered)).toEqual(structure(expected.firstElementChild!));
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe("Kbd layout", () => {
    test("sets the key in the code font", () => {
      const root = mount();
      expect(getComputedStyle(root).fontFamily).not.toBe(
        getComputedStyle(document.body).fontFamily,
      );
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-shortcut" });
      expect(root.classList.contains("culmen-kbd")).toBe(true);
      expect(root.classList.contains("app-shortcut")).toBe(true);
    });
  });

  describe("Kbd in forced colors", () => {
    test.runIf(server.browser === "chromium")("keeps the keycap outline", async () => {
      await commands.emulateForcedColors(true);
      try {
        const style = getComputedStyle(mount());
        expect(style.borderTopStyle).toBe("solid");
        expect(parseFloat(style.borderBottomWidth)).toBeGreaterThan(
          parseFloat(style.borderTopWidth),
        );
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });
}
