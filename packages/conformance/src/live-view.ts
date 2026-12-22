import type { ChangeDetails, LiveViewControl, LiveViewStatus, ScreenPoint } from "@culmen/core";
import spec from "@culmen/core/specs/live-view";
import { describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { describeStatic } from "./static.ts";

export interface LiveViewContract {
  class?: string;
  status?: LiveViewStatus;
  activity?: string;
  agent?: string;
  defaultControl?: LiveViewControl;
  onControlChange?: (control: LiveViewControl, details: ChangeDetails) => void;
  onRetry?: () => void;
  pointer?: ScreenPoint;
}

export type Render = (props: LiveViewContract, container: HTMLElement) => () => void;

const part = (root: Element, name: string) =>
  root.querySelector<HTMLElement>(`.culmen-live-view__${name}`)!;

const words = (root: Element) => part(root, "status").textContent;

const boxOf = (element: Element) => element.getBoundingClientRect();

export function describeLiveView(render: Render, { scripted = true } = {}) {
  const mount = describeStatic<typeof spec, LiveViewContract>(spec, render);

  describe("LiveView parts", () => {
    test("is a region named by its title", () => {
      const root = mount();
      expect(document.getElementById(root.getAttribute("aria-labelledby")!)).toBe(
        part(root, "title"),
      );
    });

    test("lets the person see but not use the screen while the agent has control", () => {
      const root = mount();
      expect(part(root, "content").inert).toBe(true);
      expect(part(root, "status").getAttribute("role")).toBe("status");
    });

    test("fits the picture inside the screen at every width", () => {
      const root = mount();
      for (const inlineSize of ["60rem", "18rem"]) {
        root.style.inlineSize = inlineSize;
        const screen = boxOf(part(root, "screen"));
        const picture = boxOf(part(root, "content").firstElementChild!);
        expect(picture.width).toBeLessThanOrEqual(screen.width);
        expect(picture.height).toBeLessThanOrEqual(screen.height);
        expect(screen.width / screen.height).toBeCloseTo(1.6, 1);
        expect(root.scrollWidth).toBe(root.clientWidth);
      }
    });

    test("meets the 24 by 24 CSS pixel target size", () => {
      expect(boxOf(part(mount(), "control")).height).toBeGreaterThanOrEqual(24);
    });
  });

  describe.runIf(scripted)("LiveView behavior", () => {
    test("takes over and gives back with one button that keeps focus", async () => {
      const onControlChange = vi.fn();
      const root = mount({ onControlChange, agent: "Order agent" });
      const button = part(root, "control");
      button.focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => root.dataset.control).toBe("person");
      expect(part(root, "content").inert).toBe(false);
      expect(part(root, "pointer")).toBeNull();
      expect(words(root)).toBe("You are in control. Order agent is waiting");
      expect(document.activeElement).toBe(button);
      expect(button.textContent).toBe("Give back");
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => root.dataset.control).toBe("agent");
      expect(document.activeElement).toBe(button);
      expect(onControlChange.mock.calls.map(([control, { reason }]) => [control, reason])).toEqual([
        ["person", "take-over-press"],
        ["agent", "give-back-press"],
      ]);
    });

    test("does not give back on the second press of a double click", async () => {
      const root = mount();
      await userEvent.dblClick(part(root, "control"));
      expect(root.dataset.control).toBe("person");
    });

    test("takes over once while Enter is held", async () => {
      const onControlChange = vi.fn();
      const root = mount({ onControlChange });
      part(root, "control").focus();
      await userEvent.keyboard("{Enter>4/}");
      expect(onControlChange).toHaveBeenCalledTimes(1);
      expect(root.dataset.control).toBe("person");
    });

    test("puts the pointer where the agent points, also in right-to-left text", () => {
      const root = mount({ pointer: { x: 0.25, y: 0.5 } });
      for (const dir of ["ltr", "rtl"]) {
        root.dir = dir;
        const cursor = part(root, "cursor");
        cursor.style.transition = "none";
        cursor.style.rotate = "none";
        const screen = boxOf(part(root, "screen"));
        const box = boxOf(cursor);
        expect(box.x + box.width / 2 - screen.x).toBeCloseTo(screen.width / 4, -1);
        expect(box.y + box.height * 0.15 - screen.y).toBeCloseTo(screen.height / 2, -1);
      }
    });

    test.each(["preparing", "done", "failed"] as const)("offers no control when %s", (status) => {
      const root = mount({ status, defaultControl: "person" });
      expect(part(root, "control")).toBeNull();
      expect(part(root, "content").inert).toBe(true);
      expect(words(root)).not.toBe("");
    });

    test("offers to try again after a failure", async () => {
      const onRetry = vi.fn();
      const root = mount({ status: "failed", onRetry });
      await userEvent.click(part(root, "control"));
      expect(onRetry).toHaveBeenCalledOnce();
      expect(root.dataset.control).toBe("agent");
    });
  });
}
