import spec from "@culmen/core/specs/segmented-control";
import type { SpecProps } from "@culmen/core";
import { describe, expect, test } from "vitest";
import { commands, server, userEvent } from "vitest/browser";
import { describeRadios, type RadioContract, type RadioRender } from "./radios.ts";

export type Render = RadioRender<RadioContract & SpecProps<typeof spec>>;

export function describeSegmentedControl(render: Render, options: { scripted?: boolean } = {}) {
  const mount = describeRadios(spec, render, options);
  const segments = (props?: Parameters<typeof mount>[0]) =>
    mount(props).inputs.map((input) => input.labels![0]!);

  describe("SegmentedControl layout", () => {
    test("answers the pointer on a segment that is not picked", async () => {
      const item = segments().find((segment) => !segment.matches(":has(:checked)"))!;
      const rest = getComputedStyle(item).backgroundColor;
      await userEvent.hover(item);
      await expect.poll(() => getComputedStyle(item).backgroundColor).not.toBe(rest);
    });

    test("puts segments of one width side by side", () => {
      const boxes = segments().map((segment) => segment.getBoundingClientRect());
      expect(new Set(boxes.map(({ top }) => top)).size).toBe(1);
      for (const { width } of boxes) expect(width).toBeCloseTo(boxes[0]!.width);
    });

    test("grows with its size", () => {
      const heights = spec.props.size.type.map(
        (size) =>
          mount({ size } as Partial<RadioContract>)
            .root.querySelector(".culmen-segmented-control__items")!
            .getBoundingClientRect().height,
      );
      expect(heights).toEqual(heights.toSorted((a, b) => a - b));
      expect(new Set(heights).size).toBe(heights.length);
    });

    test("hides its label from view and still names the group with it", () => {
      const { root } = mount({ labelHidden: true } as Partial<RadioContract>);
      const label = root.querySelector("legend")!;
      expect(label.getBoundingClientRect().width).toBeLessThanOrEqual(1);
      expect(root.getAttribute("aria-labelledby")).toBe(label.id);
    });
  });

  describe("SegmentedControl in forced colors", () => {
    test.runIf(server.browser === "chromium")(
      "keeps a visible boundary and tells the picked segment from the others",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const [first, picked] = segments();
          picked!.click();
          expect(getComputedStyle(first!.parentElement!).borderTopColor).not.toBe(
            getComputedStyle(document.body).backgroundColor,
          );
          await expect
            .poll(() => getComputedStyle(picked!).backgroundColor)
            .not.toBe(getComputedStyle(first!).backgroundColor);
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });
}
