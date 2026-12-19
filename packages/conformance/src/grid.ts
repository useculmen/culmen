import spec from "@culmen/core/specs/grid";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticRender } from "./static.ts";

export type Render = StaticRender<typeof spec>;

export function describeGrid(render: Render) {
  const mount = describeStatic(spec, render, { children: "Item" });

  const tracks = (props: Parameters<typeof mount>[0], width: string) => {
    const host = document.createElement("main");
    host.style.inlineSize = width;
    document.body.append(host);
    const root = mount(props, host);
    root.replaceChildren(...Array.from({ length: 12 }, () => document.createElement("span")));
    return getComputedStyle(root).gridTemplateColumns.split(" ").length;
  };

  describe("Grid layout", () => {
    test.each(spec.props.columns.type.filter((columns) => columns !== "auto"))(
      "lays out %s equal columns",
      (columns) => {
        expect(tracks({ columns }, "60rem")).toBe(Number(columns));
      },
    );

    test("fits as many columns as the space allows when columns is auto", () => {
      expect(tracks({}, "60rem")).toBe(3);
      expect(tracks({}, "20rem")).toBe(1);
    });

    test("never overflows a space narrower than one column", () => {
      const host = document.createElement("main");
      host.style.inlineSize = "10rem";
      document.body.append(host);
      const root = mount({}, host);
      expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
    });
  });
}
