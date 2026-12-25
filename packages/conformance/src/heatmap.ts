import spec from "@culmen/core/specs/heatmap";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticRender } from "./static.ts";

export type Render = StaticRender<typeof spec>;

export const heatmapFixture = {
  caption: "Calls by day and hour",
  x: "hour",
  y: "day",
  value: "calls",
  data: [
    { day: "Monday", hour: "09:00", calls: 2 },
    { day: "Monday", hour: "12:00", calls: 14 },
    { day: "Monday", hour: "15:00", calls: 8 },
    { day: "Tuesday", hour: "09:00", calls: 5 },
    { day: "Tuesday", hour: "12:00", calls: 22 },
  ],
};

const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;

const luminance = (color: string) => {
  canvas.fillStyle = color;
  canvas.fillRect(0, 0, 1, 1);
  const [red, green, blue] = [...canvas.getImageData(0, 0, 1, 1).data]
    .slice(0, 3)
    .map((channel) => {
      const share = channel / 255;
      return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
    });
  return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!;
};

const contrast = (element: Element) => {
  const { color, backgroundColor } = getComputedStyle(element);
  const [dark, light] = [luminance(color), luminance(backgroundColor)].toSorted((a, b) => a - b);
  return (light! + 0.05) / (dark! + 0.05);
};

export function describeHeatmap(render: Render) {
  const mount = describeStatic(spec, render);

  describe("Heatmap", () => {
    test("is a table named by its caption, in a region that takes focus", () => {
      const region = mount().querySelector<HTMLElement>('[role="region"]')!;
      const caption = region.querySelector("caption")!;
      expect(region.getAttribute("aria-labelledby")).toBe(caption.id);
      expect(caption.textContent).toBe(heatmapFixture.caption);
      region.focus();
      expect(document.activeElement).toBe(region);
    });

    test("shows each number in its cell and leaves a missing one blank", () => {
      const cells = [...mount().querySelectorAll("tbody td")];
      expect(cells.map((cell) => cell.textContent)).toEqual(["2", "14", "8", "5", "22", ""]);
      expect(cells.at(-1)!.hasAttribute("data-level")).toBe(false);
    });

    test.each(["light", "dark"])("keeps every step readable and distinct in %s mode", (mode) => {
      document.body.dataset.mode = mode;
      const root = mount();
      const cell = root.querySelector("tbody td")!;
      const colors = [1, 2, 3, 4, 5].map((level) => {
        cell.setAttribute("data-level", String(level));
        expect(contrast(cell)).toBeGreaterThanOrEqual(4.5);
        return getComputedStyle(cell).backgroundColor;
      });
      expect(new Set(colors).size).toBe(5);
    });

    test.each(["light", "dark"])(
      "keeps both sides of a two-sided scale readable and distinct in %s mode",
      (mode) => {
        document.body.dataset.mode = mode;
        const root = mount() as HTMLElement;
        root.dataset.scale = "two-sided";
        const cell = root.querySelector("tbody td")!;
        const colors = [1, 2, 3, 4, 5].map((level) => {
          cell.setAttribute("data-level", String(level));
          expect(contrast(cell)).toBeGreaterThanOrEqual(4.5);
          return getComputedStyle(cell).backgroundColor;
        });
        expect(new Set(colors).size).toBe(5);
      },
    );

    test("keeps the row headers in view while a wide table scrolls", () => {
      const host = document.createElement("main");
      host.style.inlineSize = "12rem";
      const region = mount({}, host).querySelector<HTMLElement>('[role="region"]')!;
      const header = region.querySelector("tbody th")!;
      const start = header.getBoundingClientRect().left;
      region.scrollLeft = region.scrollWidth;
      expect(region.scrollLeft).toBeGreaterThan(0);
      expect(header.getBoundingClientRect().left).toBeCloseTo(start, 0);
    });
  });
}
