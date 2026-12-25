import spec from "@culmen/core/specs/page-header";
import type { SpecProps } from "@culmen/core";
import { describe, expect, test } from "vitest";
import { describeStatic } from "./static.ts";

export type PageHeaderContract = SpecProps<typeof spec> & {
  title: string;
  breadcrumb?: string;
  status?: string;
  description?: string;
  start?: string;
  children?: string;
  actions?: string;
  class?: string;
};

export type Render = (props: PageHeaderContract, container: HTMLElement) => () => void;

const full = {
  breadcrumb: "Billing",
  status: "Draft",
  description: "Due on January 30.",
  actions: "Send",
};

const inside = (width: string) => {
  const host = document.createElement("main");
  host.style.inlineSize = width;
  document.body.append(host);
  return host;
};

const part = (header: Element, name: string) =>
  header.querySelector(`.culmen-page-header__${name}`)!.getBoundingClientRect();

export function describePageHeader(render: Render) {
  const mount = describeStatic(spec, render, { title: "Invoices" });

  describe("PageHeader layout", () => {
    test("names the page with one h1", () => {
      const header = mount(full);
      expect([...header.querySelectorAll("h1")].map((heading) => heading.textContent)).toEqual([
        "Invoices",
      ]);
    });

    test("puts the actions beside the title where there is room", () => {
      const header = mount(full, inside("48rem"));
      expect(part(header, "actions").top).toBe(part(header, "heading").top);
      expect(part(header, "actions").right).toBeCloseTo(header.getBoundingClientRect().right, 0);
    });

    test("gives the actions a row of their own under the title in a narrow place", () => {
      const header = mount(full, inside("18rem"));
      expect(part(header, "actions").top).toBeGreaterThan(part(header, "description").bottom);
      expect(part(header, "actions").width).toBe(header.getBoundingClientRect().width);
    });

    test("puts the children beside the title in a wide place and under it in a narrow one", () => {
      const wide = mount({ ...full, children: "Find" }, inside("70rem"));
      expect(part(wide, "content").top).toBeLessThan(part(wide, "description").bottom);
      expect(part(wide, "content").right).toBeLessThan(part(wide, "actions").left);
      const middle = mount({ ...full, children: "Find" }, inside("48rem"));
      expect(part(middle, "content").top).toBeGreaterThan(part(middle, "description").bottom);
      expect(part(middle, "actions").top).toBeLessThan(part(middle, "heading").bottom);
      const narrow = mount({ ...full, children: "Find" }, inside("18rem"));
      expect(part(narrow, "content").top).toBeGreaterThan(part(narrow, "actions").bottom);
    });

    test("puts the start before the title at every width", () => {
      for (const width of ["70rem", "18rem"]) {
        const header = mount({ ...full, start: "Back" }, inside(width));
        expect(part(header, "start").right).toBeLessThan(part(header, "heading").left);
        expect(part(header, "start").top).toBeLessThan(part(header, "heading").bottom);
      }
    });

    test("stays as wide as its place when the app gives it padding", () => {
      const place = inside("18rem");
      const header = mount(full, place);
      header.style.padding = "1rem";
      expect(header.getBoundingClientRect().width).toBe(place.getBoundingClientRect().width);
    });

    test("keeps a long title and description inside a narrow place", () => {
      const long = `${"a".repeat(32)}@${"b".repeat(27)}.com`;
      const header = mount({ ...full, title: long, description: long }, inside("18rem"));
      expect(header.scrollWidth).toBeLessThanOrEqual(header.clientWidth);
    });
  });
}
