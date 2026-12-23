import spec from "@culmen/core/specs/message-versions";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticRender } from "./static.ts";

export type Render = StaticRender<typeof spec>;

export const messageVersionsFixture = { defaultValue: 2, total: 3 } as const;

export function describeMessageVersions(render: Render) {
  const mount = describeStatic(spec, render);

  describe("MessageVersions", () => {
    test("is a named group whose buttons say where they go", () => {
      const root = mount();
      expect(root.getAttribute("role")).toBe("group");
      expect(root.getAttribute("aria-label")).toBe("Versions");
      expect(
        [...root.querySelectorAll("button")].map((button) => button.getAttribute("aria-label")),
      ).toEqual(["Previous version", "Next version"]);
    });

    test("says the position in words in a status region and hides the short count from it", () => {
      const root = mount();
      expect(root.querySelector('[role="status"]')!.textContent).toBe("Version 2 of 3");
      expect(
        root.querySelector(".culmen-message-versions__count")!.getAttribute("aria-hidden"),
      ).toBe("true");
    });

    test("gives each button a 24 by 24 CSS pixel target", () => {
      for (const button of mount().querySelectorAll("button")) {
        const { width, height } = button.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });
  });
}
