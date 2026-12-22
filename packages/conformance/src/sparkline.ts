import spec from "@culmen/core/specs/sparkline";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticRender } from "./static.ts";

export type Render = StaticRender<typeof spec>;

export const sparklineFixture = {
  values: [31, 34, 33, 39, 42, 48],
  label: "Revenue rose from $31k to $48k in six weeks",
};

export function describeSparkline(render: Render) {
  const mount = describeStatic(spec, render);

  describe("Sparkline", () => {
    test("is an image named by its label", () => {
      const root = mount();
      expect(root.getAttribute("role")).toBe("img");
      expect(root.getAttribute("aria-label")).toBe(sparklineFixture.label);
    });

    test("fills the width it is given and keeps its height", () => {
      const host = document.createElement("main");
      host.style.inlineSize = "20rem";
      const { width, height } = mount({}, host).getBoundingClientRect();
      expect([width, height]).toEqual([320, 32]);
    });

    test("shades the space under the line only when asked", () => {
      const [shaded, plain] = [true, false].map(
        (area) =>
          getComputedStyle(mount({ area }).querySelector(".culmen-sparkline__area")!).display,
      );
      expect(shaded).not.toBe("none");
      expect(plain).toBe("none");
    });

    test("gives every tone its own color", () => {
      const colors = spec.props.tone.type.map((tone) => getComputedStyle(mount({ tone })).stroke);
      expect(new Set(colors).size).toBe(colors.length);
    });
  });
}
