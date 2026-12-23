import spec from "@culmen/core/specs/scene";
import { describe, expect, test } from "vitest";
import { commands, server } from "vitest/browser";
import { describeStatic, type StaticRender } from "./static.ts";

export type Render = StaticRender<typeof spec>;

const systemColor = (name: string) => {
  const probe = document.createElement("span");
  probe.style.color = name;
  document.body.append(probe);
  return getComputedStyle(probe).color;
};

const paint = (root: Element, selector: string) => getComputedStyle(root.querySelector(selector)!);

export function describeScene(render: Render) {
  const mount = describeStatic(spec, render);

  describe("Scene", () => {
    test("is hidden from assistive technology", () => {
      const root = mount();
      expect(root.getAttribute("aria-hidden")).toBe("true");
      expect(root.hasAttribute("role")).toBe(false);
    });

    test("keeps its shape at the size it is given and in a narrower space", () => {
      const root = mount();
      const size = () => {
        const { width, height } = root.getBoundingClientRect();
        return [width, height];
      };
      expect(size()).toEqual([176, 132]);
      root.style.setProperty("--culmen-scene-size", "20rem");
      expect(size()).toEqual([320, 240]);
      root.parentElement!.style.inlineSize = "100px";
      expect(size()).toEqual([100, 75]);
    });

    test("takes the color of its peak from the theme", () => {
      const host = document.createElement("main");
      host.style.setProperty("--culmen-color-accent-bg", "rgb(0, 128, 0)");
      const root = mount({}, host);
      expect(paint(root, '[data-fill="peak"]').fill).toBe("rgb(0, 128, 0)");
      expect(paint(root, '[data-fill="peak"]').stroke).toBe("none");
      expect(paint(root, '[data-stroke="line"]:not([data-fill])').fill).toBe("none");
    });

    test.runIf(server.browser === "chromium")("stays visible in forced colors", async () => {
      await commands.emulateForcedColors(true);
      try {
        const root = mount();
        for (const path of root.querySelectorAll("[data-stroke], [data-fill='peak']"))
          expect(getComputedStyle(path).stroke).toBe(systemColor("CanvasText"));
        for (const path of root.querySelectorAll("[data-fill]"))
          expect(getComputedStyle(path).fill).toBe(systemColor("Canvas"));
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });
}
