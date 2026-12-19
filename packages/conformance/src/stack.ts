import spec from "@culmen/core/specs/stack";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticRender } from "./static.ts";

export type Render = StaticRender<typeof spec>;

export function describeStack(render: Render) {
  const mount = describeStatic(spec, render, { children: "Item" });

  const filled = (props: Parameters<typeof mount>[0]) => {
    const root = mount(props);
    root.replaceChildren(document.createElement("span"), document.createElement("span"));
    for (const child of root.children)
      (child as HTMLElement).style.cssText = "inline-size: 40px; block-size: 20px";
    return [...root.children].map((child) => child.getBoundingClientRect());
  };

  describe("Stack layout", () => {
    test("stacks children down a column with the gap between them", () => {
      const [first, second] = filled({ gap: "4" });
      expect(second!.top - first!.bottom).toBe(16);
      expect(second!.left).toBe(first!.left);
    });

    test("lays children along a row", () => {
      const [first, second] = filled({ direction: "row", gap: "2", align: "start" });
      expect(second!.left - first!.right).toBe(8);
      expect(second!.top).toBe(first!.top);
    });

    test("uses a different gap for each step", () => {
      const gaps = spec.props.gap.type.map((gap) => getComputedStyle(mount({ gap })).rowGap);
      expect(new Set(gaps).size).toBe(gaps.length);
    });
  });
}
