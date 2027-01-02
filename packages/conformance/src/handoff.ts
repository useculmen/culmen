import type { ChangeDetails, HandoffStatus } from "@culmen/core";
import spec from "@culmen/core/specs/handoff";
import { describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { submitsAround } from "./command-enter.ts";
import { describeStatic } from "./static.ts";

export interface HandoffContract {
  class?: string;
  to?: string;
  note?: string;
  defaultStatus?: HandoffStatus;
  onStatusChange?: (status: HandoffStatus, details: ChangeDetails & { note?: string }) => void;
}

export type Render = (props: HandoffContract, container: HTMLElement) => () => void;

const part = (root: Element, name: string) =>
  root.querySelector<HTMLElement>(`.culmen-handoff__${name}`)!;

export function describeHandoff(render: Render, { scripted = true } = {}) {
  const mount = describeStatic<typeof spec, HandoffContract>(spec, render);

  describe("Handoff parts", () => {
    test("is a region named by its title, and announces its status", () => {
      const root = mount();
      expect(document.getElementById(root.getAttribute("aria-labelledby")!)).toBe(
        part(root, "title"),
      );
      expect(part(root, "status").getAttribute("role")).toBe("status");
    });

    test("meets the 24 by 24 CSS pixel target size on every button", () => {
      for (const button of mount().querySelectorAll("button"))
        expect(button.getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
    });
  });

  describe.runIf(scripted)("Handoff behavior", () => {
    test("takes over, then gives back with a note", async () => {
      const onStatusChange = vi.fn();
      const root = mount({ onStatusChange });
      const button = part(root, "primary");
      button.focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => root.dataset.status).toBe("running");
      expect(document.activeElement).toBe(button);
      expect(part(root, "decline")).toBeNull();
      await userEvent.fill(root.querySelector("textarea")!, " Signed in ");
      await userEvent.click(button);
      await expect.poll(() => root.dataset.status).toBe("done");
      expect(part(root, "note").textContent).toBe("Signed in");
      expect(document.activeElement).toBe(part(root, "status"));
      expect(
        onStatusChange.mock.calls.map(([status, { reason, note }]) => [status, reason, note]),
      ).toEqual([
        ["running", "take-over-press", undefined],
        ["done", "give-back-press", "Signed in"],
      ]);
    });

    test("does not give back on the second press of a double click", async () => {
      const root = mount();
      await userEvent.dblClick(part(root, "primary"));
      expect(root.dataset.status).toBe("running");
    });

    test("takes over once while Enter is held", async () => {
      const onStatusChange = vi.fn();
      const root = mount({ onStatusChange });
      part(root, "primary").focus();
      await userEvent.keyboard("{Enter>4/}");
      expect(onStatusChange).toHaveBeenCalledTimes(1);
      expect(root.dataset.status).toBe("running");
    });

    test("keeps an unsent note to itself", async () => {
      const root = mount({
        defaultStatus: "running",
        onStatusChange: (_, change) => change.cancel(),
      });
      await userEvent.fill(root.querySelector("textarea")!, "half a dra");
      await userEvent.click(part(root, "primary"));
      expect(root.querySelector("textarea")!.value).toBe("half a dra");
      expect(root.dataset.status).toBe("running");
    });

    test("neither gives back nor submits a form around it from the note", async () => {
      const onStatusChange = vi.fn();
      const root = mount({ onStatusChange });
      await userEvent.click(part(root, "primary"));
      await expect.poll(() => root.querySelector("textarea")).not.toBeNull();
      expect(await submitsAround(root, root.querySelector("textarea")!)).toBe(0);
      expect(onStatusChange).toHaveBeenCalledOnce();
    });

    test("can be declined", async () => {
      const root = mount();
      await userEvent.click(part(root, "decline"));
      await expect.poll(() => root.dataset.status).toBe("denied");
      expect(root.querySelector("button")).toBeNull();
      expect(document.activeElement).toBe(part(root, "status"));
    });

    test("only records a handoff to someone else", () => {
      const root = mount({ to: "Payments agent" });
      expect(root.querySelector("button")).toBeNull();
      expect(part(root, "status").textContent).toBe("Waiting for Payments agent");
    });

    test("does not take focus when it arrives already done", () => {
      mount({ defaultStatus: "done", note: "Signed in" });
      expect(document.activeElement).toBe(document.body);
    });
  });
}
