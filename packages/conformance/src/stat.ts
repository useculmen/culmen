import spec from "@culmen/core/specs/stat";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticRender } from "./static.ts";

export type Render = StaticRender<typeof spec>;

export const statFixture = {
  label: "Revenue",
  value: "$48,250",
  change: "Up 12.4% from last month",
} as const;

const part = (root: HTMLElement, name: string) =>
  root.querySelector<HTMLElement>(`.culmen-stat__${name}`)!;

export function describeStat(render: Render) {
  const mount = describeStatic(spec, render);

  describe("Stat", () => {
    test("stacks the label, the value and the change in order", () => {
      const root = mount();
      const parts = ["label", "value", "change"].map((name) => part(root, name));
      expect(parts.map((node) => node.textContent)).toEqual([
        statFixture.label,
        statFixture.value,
        statFixture.change,
      ]);
      const tops = parts.map((node) => node.getBoundingClientRect().top);
      expect(tops).toEqual(tops.toSorted((a, b) => a - b));
    });

    test("sets the value larger than its label", () => {
      const root = mount();
      expect(parseFloat(getComputedStyle(part(root, "value")).fontSize)).toBeGreaterThan(
        parseFloat(getComputedStyle(part(root, "label")).fontSize),
      );
    });

    test("colors the change by tone", () => {
      const colors = spec.props.tone.type.map(
        (tone) => getComputedStyle(part(mount({ tone }), "change")).color,
      );
      expect(new Set(colors).size).toBe(colors.length);
    });
  });
}
