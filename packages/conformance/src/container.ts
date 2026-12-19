import spec from "@culmen/core/specs/container";
import { describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import { describeStatic, type StaticRender } from "./static.ts";

export type Render = StaticRender<typeof spec>;

export function describeContainer(render: Render) {
  const mount = describeStatic(spec, render, { children: "Content" });

  describe("Container layout", () => {
    test("caps its width at each size and centers itself", async () => {
      await page.viewport(1600, 600);
      const widths = spec.props.size.type.map((size) => {
        const rect = mount({ size }).getBoundingClientRect();
        expect(Math.round(rect.left)).toBe(Math.round(innerWidth - rect.right));
        return rect.width;
      });
      expect(widths).toEqual([640, 768, 1024, 1280, innerWidth]);
      await page.viewport(414, 896);
    });

    test("pads its sides and is a size container", () => {
      const style = getComputedStyle(mount());
      expect(style.paddingInlineStart).toBe("16px");
      expect(style.containerType).toBe("inline-size");
    });
  });
}
