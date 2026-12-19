import spec from "@culmen/core/specs/shimmer";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticRender } from "./static.ts";

export type Render = StaticRender<typeof spec>;

export function describeShimmer(render: Render) {
  const mount = describeStatic(spec, render, { children: "Thinking" });

  describe("Shimmer text", () => {
    test("sweeps a highlight through the text over a readable base color", () => {
      const style = getComputedStyle(mount());
      expect(style.animationName).toBe("culmen-shimmer-sweep");
      expect(style.backgroundClip).toBe("text");
      expect(style.color).not.toBe("rgba(0, 0, 0, 0)");
    });
  });
}
