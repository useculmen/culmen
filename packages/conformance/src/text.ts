import spec from "@culmen/core/specs/text";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticRender } from "./static.ts";

export type Render = StaticRender<typeof spec>;

export function describeText(render: Render) {
  const mount = describeStatic(spec, render, { children: "Saved a minute ago" });

  describe("Text layout", () => {
    test("grows with each size", () => {
      const sizes = spec.props.size.type.map((size) =>
        parseFloat(getComputedStyle(mount({ size })).fontSize),
      );
      expect(sizes).toEqual(sizes.toSorted((a, b) => a - b));
      expect(new Set(sizes).size).toBe(sizes.length);
    });

    test("gives every tone its own color", () => {
      const colors = spec.props.tone.type.map((tone) => getComputedStyle(mount({ tone })).color);
      expect(new Set(colors).size).toBe(colors.length);
    });

    test("cuts truncated text to one line that fits its parent", () => {
      const host = document.createElement("main");
      host.style.inlineSize = "6rem";
      document.body.append(host);
      const root = mount({ truncate: true, children: "A value far too long to fit" }, host);
      expect(root.getBoundingClientRect().width).toBeLessThanOrEqual(96);
      expect(root.scrollWidth).toBeGreaterThan(root.clientWidth);
      expect(getComputedStyle(root).textOverflow).toBe("ellipsis");
    });
  });
}
