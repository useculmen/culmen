import spec from "@culmen/core/specs/segmented-bar";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticRender } from "./static.ts";

export type Render = StaticRender<typeof spec>;

export const segmentedBarFixture = {
  "aria-label": "Storage by file type",
  max: 100,
  remainderLabel: "Free",
  segments: [
    { label: "Images", value: 40 },
    { label: "Documents", value: 25 },
    { label: "Video", value: 10 },
  ],
};

export function describeSegmentedBar(render: Render) {
  const mount = describeStatic(spec, render);

  describe("SegmentedBar", () => {
    test("gives each part its share of the track", () => {
      const root = mount();
      const track = root.querySelector(".culmen-segmented-bar__track")!.getBoundingClientRect();
      const shares = [...root.querySelectorAll(".culmen-segmented-bar__segment")].map(
        (segment) => segment.getBoundingClientRect().width / track.width,
      );
      expect(shares.map((share) => Math.round(share * 100))).toEqual([40, 25, 10]);
    });

    test("names every part, and what is left of the limit, in a list", () => {
      const items = [...mount().querySelectorAll("li")];
      expect(items.map((item) => [...item.children].map((part) => part.textContent))).toEqual([
        ...segmentedBarFixture.segments.map(({ label, value }) => [label, String(value)]),
        ["Free", "25"],
      ]);
    });

    test("gives a part and its name the same color, and every part its own", () => {
      const root = mount();
      const colors = (selector: string, pseudo?: string) =>
        [...root.querySelectorAll(selector)].map(
          (element) => getComputedStyle(element, pseudo).backgroundColor,
        );
      const segments = colors(".culmen-segmented-bar__segment");
      expect(segments).toEqual(colors(".culmen-segmented-bar__item[data-series]", "::before"));
      expect(new Set(segments).size).toBe(segments.length);
    });
  });
}
