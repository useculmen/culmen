import spec from "@culmen/core/specs/shortcut-list";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticRender } from "./static.ts";

export type Render = StaticRender<typeof spec>;

export const shortcutListFixture = [
  { description: "Open the next issue", hint: "J" },
  { description: "Open the previous issue", hint: "K" },
  { description: "Search or run a command", hint: "Ctrl+K" },
] as const;

export function describeShortcutList(render: Render) {
  const mount = describeStatic(spec, render);

  describe("ShortcutList", () => {
    test("pairs each description with its keys in a description list", () => {
      const root = mount();
      expect(root.tagName).toBe("DL");
      expect(
        [...root.querySelectorAll(":scope > div")].map((item) => [
          item.querySelector("dt")?.textContent,
          item.querySelector("dd > kbd")?.textContent,
        ]),
      ).toEqual(shortcutListFixture.map((entry) => [entry.description, entry.hint]));
    });

    test("puts the keys at the end of the row", () => {
      const item = mount().querySelector(".culmen-shortcut-list__item")!;
      const description = item.querySelector("dt")!.getBoundingClientRect();
      const keys = item.querySelector("dd")!.getBoundingClientRect();
      expect(keys.left).toBeGreaterThanOrEqual(description.right);
      expect(Math.round(keys.right)).toBe(Math.round(item.getBoundingClientRect().right));
    });
  });
}
