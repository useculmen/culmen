import spec from "@culmen/core/specs/stat";
import { describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { describeStatic, type StaticContract } from "./static.ts";

export type StatContract = StaticContract<typeof spec> & { href?: string };

export type Render = (props: StatContract, container: HTMLElement) => () => void;

export const statFixture = {
  label: "Revenue",
  value: "$48,250",
  change: "Up 12.4% from last month",
} as const;

const part = (root: HTMLElement, name: string) =>
  root.querySelector<HTMLElement>(`.culmen-stat__${name}`)!;

export function describeStat(render: Render, { linked = true } = {}) {
  const mount = describeStatic<typeof spec, StatContract>(spec, render);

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

    test.runIf(linked)("makes the whole stat one link named by its label", async () => {
      const root = mount({ href: "#revenue" });
      const links = root.querySelectorAll("a");
      expect(links).toHaveLength(1);
      const link = links[0]!;
      expect(link.textContent).toBe(statFixture.label);
      expect(link.getAttribute("href")).toBe("#revenue");
      const { x, y, width, height } = part(root, "change").getBoundingClientRect();
      expect(document.elementFromPoint(x + width / 2, y + height / 2)).toBe(link);
      await userEvent.tab();
      expect(document.activeElement).toBe(link);
      expect(getComputedStyle(link, "::after").outlineStyle).toBe("solid");
    });

    test("colors the change by tone", () => {
      const colors = spec.props.tone.type.map(
        (tone) => getComputedStyle(part(mount({ tone }), "change")).color,
      );
      expect(new Set(colors).size).toBe(colors.length);
    });
  });
}
