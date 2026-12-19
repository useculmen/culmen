import spec from "@culmen/core/specs/visually-hidden";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticRender } from "./static.ts";

export type Render = StaticRender<typeof spec>;

export function describeVisuallyHidden(render: Render) {
  const mount = describeStatic(spec, render, { children: "Opens in a new tab" });

  describe("VisuallyHidden layout", () => {
    test("takes no visible space and keeps its text for screen readers", () => {
      const root = mount();
      const rect = root.getBoundingClientRect();
      expect(rect.width).toBeLessThanOrEqual(1);
      expect(rect.height).toBeLessThanOrEqual(1);
      expect(getComputedStyle(root).position).toBe("absolute");
      expect(root.textContent).toBe("Opens in a new tab");
    });

    test("shows itself while focus is inside when focusable", () => {
      const root = mount({ focusable: true });
      const link = document.createElement("a");
      link.href = "#main";
      link.textContent = "Skip to content";
      root.replaceChildren(link);
      expect(getComputedStyle(root).position).toBe("absolute");
      link.focus();
      expect(getComputedStyle(root).position).toBe("static");
    });
  });
}
