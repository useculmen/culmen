import spec from "@culmen/core/specs/live-region";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticRender } from "./static.ts";

export type Render = StaticRender<typeof spec>;

export function describeLiveRegion(render: Render) {
  const mount = describeStatic(spec, render, { children: "Saved" });

  describe("LiveRegion behavior", () => {
    test("is a polite, atomic live region by default", () => {
      const root = mount();
      expect(root.getAttribute("aria-live")).toBe("polite");
      expect(root.getAttribute("aria-atomic")).toBe("true");
    });

    test("is out of sight", () => {
      const rect = mount().getBoundingClientRect();
      expect(rect.width).toBeLessThanOrEqual(1);
      expect(rect.height).toBeLessThanOrEqual(1);
    });
  });
}
