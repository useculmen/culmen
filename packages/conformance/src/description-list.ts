import spec from "@culmen/core/specs/description-list";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticRender } from "./static.ts";

export type Render = StaticRender<typeof spec>;

export const descriptionListFixture = [
  { term: "Owner", details: "Ada Okafor" },
  { term: "Team", details: "Platform" },
  { term: "Due", details: "October 22, 2026" },
] as const;

const boxes = (root: HTMLElement) =>
  [...root.querySelectorAll(".culmen-description-list__item")].map((item) => ({
    item: item.getBoundingClientRect(),
    term: item.querySelector("dt")!.getBoundingClientRect(),
    details: item.querySelector("dd")!.getBoundingClientRect(),
  }));

const host = (inlineSize: string) => {
  const element = document.createElement("main");
  element.style.inlineSize = inlineSize;
  return element;
};

export function describeDescriptionList(render: Render) {
  const mount = describeStatic(spec, render);

  describe("DescriptionList layout", () => {
    test("lines the details up beside their terms in rows", () => {
      const rows = boxes(mount({}, host("30rem")));
      expect(new Set(rows.map((row) => row.details.left)).size).toBe(1);
      for (const row of rows) {
        expect(row.details.left).toBeGreaterThanOrEqual(row.term.right);
        expect(row.details.top).toBe(row.term.top);
      }
    });

    test("moves the details under their term when the row is narrow", () => {
      for (const row of boxes(mount({}, host("14rem"))))
        expect(row.details.top).toBeGreaterThanOrEqual(row.term.bottom);
    });

    test("fits as many columns as there is room for in a grid", () => {
      const columns = ["14rem", "28rem", "48rem"].map((inlineSize) => {
        const items = boxes(mount({ layout: "grid" }, host(inlineSize)));
        return new Set(items.map(({ item }) => item.left)).size;
      });
      expect(columns).toEqual([1, 2, 3]);
    });
  });
}
