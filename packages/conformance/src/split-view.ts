import spec from "@culmen/core/specs/split-view";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticRender } from "./static.ts";

export type Render = StaticRender<typeof spec>;

export const splitViewFixture = {
  list: "Conversations",
  detail: "Launch date for the retry fix",
} as const;

const panes = (root: HTMLElement) =>
  [".culmen-split-view__list", ".culmen-split-view__detail"].map((selector) =>
    root.querySelector<HTMLElement>(selector)!.getBoundingClientRect(),
  );

export function describeSplitView(render: Render) {
  const mount = describeStatic(spec, render);

  const mountIn = (inlineSize: string, open: boolean) => {
    const host = document.createElement("main");
    host.style.inlineSize = inlineSize;
    host.style.blockSize = "20rem";
    document.body.append(host);
    return mount({ open }, host);
  };

  describe("SplitView", () => {
    test.each([false, true])("sets the panes side by side in a wide container, open %s", (open) => {
      const root = mountIn("60rem", open);
      const [list, detail] = panes(root);
      expect(list!.width).toBeGreaterThan(0);
      expect(detail!.left).toBeGreaterThanOrEqual(list!.right);
      expect(Math.round(detail!.right)).toBe(Math.round(root.getBoundingClientRect().right));
    });

    test("shows only the list in a narrow container when nothing is open", () => {
      const root = mountIn("22rem", false);
      const [list, detail] = panes(root);
      expect(Math.round(list!.width)).toBe(Math.round(root.getBoundingClientRect().width));
      expect(detail!.width).toBe(0);
    });

    test("shows only the detail in a narrow container when a record is open", () => {
      const root = mountIn("22rem", true);
      const [list, detail] = panes(root);
      expect(list!.width).toBe(0);
      expect(Math.round(detail!.width)).toBe(Math.round(root.getBoundingClientRect().width));
    });
  });
}
