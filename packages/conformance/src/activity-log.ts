import { activityTones, type ActivityEntry } from "@culmen/core";
import spec from "@culmen/core/specs/activity-log";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticRender } from "./static.ts";

export type Render = StaticRender<typeof spec>;

export const activityLogFixture: readonly ActivityEntry[] = [
  { title: "Read the failing test", description: "upload.test.ts", time: "10:41" },
  { title: "Fixed the retry loop", description: "2 files changed", time: "10:43", tone: "success" },
  { title: "Test run failed", description: "3 of 128 tests failed", time: "10:44", tone: "danger" },
];

export function describeActivityLog(render: Render) {
  const mount = describeStatic(spec, render);

  describe("ActivityLog", () => {
    test("is a log whose entries are an ordered list", () => {
      const root = mount();
      expect(root.getAttribute("role")).toBe("log");
      expect(
        [...root.querySelectorAll("ol > li .culmen-activity-log__title")].map(
          (title) => title.textContent,
        ),
      ).toEqual(activityLogFixture.map((entry) => entry.title));
    });

    test("gives every tone its own marker shape", () => {
      const shapes = [...mount().querySelectorAll(".culmen-activity-log__marker")].map((marker) => {
        const style = getComputedStyle(marker);
        return [
          style.borderRadius,
          style.backgroundColor === "rgba(0, 0, 0, 0)",
          style.rotate,
        ].join();
      });
      expect(new Set(shapes).size).toBe(activityTones.length);
    });
  });
}
