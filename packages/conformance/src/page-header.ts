import spec from "@culmen/core/specs/page-header";
import type { SpecProps } from "@culmen/core";
import { describe, expect, test } from "vitest";
import { describeStatic } from "./static.ts";

export type PageHeaderContract = SpecProps<typeof spec> & {
  title: string;
  breadcrumb?: string;
  status?: string;
  description?: string;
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

    test("keeps a long title and description inside a narrow place", () => {
      const long = `${"a".repeat(32)}@${"b".repeat(27)}.com`;
      const header = mount({ ...full, title: long, description: long }, inside("18rem"));
      expect(header.scrollWidth).toBeLessThanOrEqual(header.clientWidth);
    });
  });
}
