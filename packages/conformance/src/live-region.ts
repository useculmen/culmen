import spec from "@culmen/core/specs/live-region";
import { sharedAnnouncer } from "@culmen/core";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticRender } from "./static.ts";

export type Render = StaticRender<typeof spec>;

export function describeLiveRegion(render: Render, { scripted = true } = {}) {
  const mount = describeStatic(spec, render, { children: "Saved" });

  describe("LiveRegion behavior", () => {
    test.runIf(scripted)("leaves the speaking to the shared announcer", async () => {
      const root = mount({ politeness: "assertive" });
      expect(root.getAttribute("aria-live")).toBe("off");
      root.textContent = "Upload failed";
      await expect
        .poll(() => sharedAnnouncer().history().at(-1))
        .toEqual({ text: "Upload failed", priority: "now" });
    });

    test.runIf(!scripted)("is a polite, atomic live region by default", () => {
      const root = mount();
      expect(root.getAttribute("aria-live")).toBe("polite");
      expect(root.getAttribute("aria-atomic")).toBe("true");
    });

    test("is out of sight", () => {
      const rect = mount().getBoundingClientRect();
      expect(rect.width).toBeLessThanOrEqual(1);
      expect(rect.height).toBeLessThanOrEqual(1);
    });
  });
}
