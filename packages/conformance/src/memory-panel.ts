import type { ChangeDetails, MemoryRow } from "@culmen/core";
import spec from "@culmen/core/specs/memory-panel";
import { describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { describeStatic } from "./static.ts";

export const memoryFixture: readonly MemoryRow[] = [
  {
    id: "tax",
    text: "Prices are always without tax.",
    source: "Invoice review",
    time: "12 March",
  },
];

export interface MemoryPanelContract {
  class?: string;
  onAdd?: (text: string, details: ChangeDetails) => void | Promise<void>;
  onEdit?: (id: string, text: string, details: ChangeDetails) => void | Promise<void>;
  onForget?: (id: string, details: ChangeDetails) => void;
}

export type Render = (props: MemoryPanelContract, container: HTMLElement) => () => void;

const part = (root: Element, name: string) =>
  root.querySelector<HTMLElement>(`.culmen-memory-panel__${name}`)!;

const field = (root: Element) => root.querySelector("textarea")!;

export function describeMemoryPanel(render: Render, { scripted = true } = {}) {
  const mount = describeStatic<typeof spec, MemoryPanelContract>(spec, render);

  describe.runIf(scripted)("MemoryPanel behavior", () => {
    test("adds what the person writes and goes back to the button", async () => {
      const onAdd = vi.fn();
      const root = mount({ onAdd });
      await userEvent.click(part(root, "add"));
      await expect.poll(() => document.activeElement).toBe(field(root));
      await userEvent.keyboard(" Ada signs the contracts. ");
      await userEvent.click(part(root, "save"));
      await expect.poll(() => field(root)).toBeNull();
      expect(onAdd.mock.calls[0]![0]).toBe("Ada signs the contracts.");
      expect(document.activeElement).toBe(part(root, "add"));
    });

    test("corrects a memory, and leaves it alone with Escape", async () => {
      const onEdit = vi.fn();
      const root = mount({ onEdit });
      await userEvent.click(part(root, "edit"));
      await userEvent.fill(field(root), "Prices include tax.");
      await userEvent.keyboard("{Escape}");
      expect(onEdit).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(part(root, "edit"));
      await userEvent.click(part(root, "edit"));
      expect(field(root).value).toBe("Prices are always without tax.");
      await userEvent.fill(field(root), "Prices include tax.");
      await userEvent.keyboard("{Control>}{Enter}{/Control}");
      await expect.poll(() => field(root)).toBeNull();
      expect(onEdit.mock.calls[0]!.slice(0, 2)).toEqual(["tax", "Prices include tax."]);
    });

    test.each([
      ["fails", () => Promise.reject(new Error("offline")), "Not saved. Try again."],
      [
        "throws",
        () => {
          throw new Error("offline");
        },
        "Not saved. Try again.",
      ],
      ["is refused", (_: string, details: ChangeDetails) => details.cancel(), undefined],
    ])("keeps the text when saving %s", async (_, onAdd, message) => {
      const root = mount({ onAdd });
      await userEvent.click(part(root, "add"));
      await userEvent.fill(field(root), "Ada signs the contracts.");
      await userEvent.click(part(root, "save"));
      await expect.poll(() => part(root, "problem")?.textContent).toBe(message);
      expect(field(root).value).toBe("Ada signs the contracts.");
    });

    test("forgets a memory", async () => {
      const onForget = vi.fn();
      const root = mount({ onForget });
      part(root, "forget").focus();
      await userEvent.keyboard("{Enter}");
      expect(onForget.mock.calls[0]![0]).toBe("tax");
    });
  });
}
