import spec from "@culmen/core/specs/funnel";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticRender } from "./static.ts";

export type Render = StaticRender<typeof spec>;

export const funnelFixture = {
  "aria-label": "Signup",
  steps: [
    { label: "Visited", value: 12000 },
    { label: "Signed up", value: 4500 },
    { label: "Paid", value: 900 },
  ],
};

export function describeFunnel(render: Render) {
  const mount = describeStatic(spec, render);

  describe("Funnel", () => {
    test("is a named ordered list that gives each step in words", () => {
      const root = mount();
      expect(root.localName).toBe("ol");
      expect(root.getAttribute("aria-label")).toBe(funnelFixture["aria-label"]);
      expect(
        [...root.children].map((step) =>
          [...step.querySelectorAll("span")].map((part) => part.textContent),
        ),
      ).toEqual([
        ["Visited", "12,000"],
        ["Signed up", "4,500", "37.5% continued"],
        ["Paid", "900", "20% continued"],
      ]);
    });

    test("gives each bar its share of the first step", () => {
      const host = document.createElement("main");
      host.style.inlineSize = "20rem";
      const widths = [...mount({}, host).querySelectorAll(".culmen-funnel__bar")].map(
        (bar) => bar.getBoundingClientRect().width,
      );
      expect(widths.map((width) => Math.round(width))).toEqual([320, 120, 24]);
    });
  });
}
