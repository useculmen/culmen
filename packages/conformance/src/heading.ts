import spec from "@culmen/core/specs/heading";
import { describe, expect, test } from "vitest";
import { spacing, spacingOfItsSize } from "./letter-spacing.ts";
import { describeStatic, type StaticContract, type StaticRender } from "./static.ts";

export type HeadingContract = StaticContract<typeof spec> & { level?: 1 | 2 | 3 | 4 | 5 | 6 };

export type Render = (props: HeadingContract, container: HTMLElement) => () => void;

export function describeHeading(render: Render, { levels = true } = {}) {
  const mount = describeStatic(spec, render as StaticRender<typeof spec>, {
    children: "Billing",
  });

  describe("Heading layout", () => {
    test("grows with each size", () => {
      const sizes = spec.props.size.type.map((size) =>
        parseFloat(getComputedStyle(mount({ size })).fontSize),
      );
      expect(sizes).toEqual(sizes.toSorted((a, b) => a - b));
      expect(new Set(sizes).size).toBe(sizes.length);
    });

    test("sets the letters of its three largest sizes closer together", () => {
      const headings = spec.props.size.type.map((size) => mount({ size }));
      expect(headings.map(spacing)).toEqual(headings.map(spacingOfItsSize));
      expect(headings.filter((heading) => spacing(heading) < 0)).toHaveLength(3);
    });

    test("has no margin of its own", () => {
      expect(getComputedStyle(mount()).marginBlock).toBe("0px");
    });

    test.runIf(levels)("level sets the element and leaves the size alone", () => {
      const host = document.createElement("main");
      document.body.append(host);
      const second = mount({}, host);
      const fourth = mount({ level: 4 } as HeadingContract, host);
      expect(second.localName).toBe("h2");
      expect(fourth.localName).toBe("h4");
      expect(getComputedStyle(fourth).fontSize).toBe(getComputedStyle(second).fontSize);
    });
  });
}
