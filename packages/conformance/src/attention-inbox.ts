import spec from "@culmen/core/specs/attention-inbox";
import type { AttentionRow, ChangeDetails } from "@culmen/core";
import { describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";
import { renderMarkup } from "./markup.ts";
import { describeStatic, type StaticContract } from "./static.ts";

export const attentionFixture: readonly AttentionRow[] = [
  {
    id: "migration",
    title: "Run the database migration",
    kind: "approval",
    agent: "Release agent",
    detail: "Adds a column to 2 million rows",
    note: "Expires in 4 min",
    blocks: 2,
  },
  {
    id: "region",
    title: "Which region should the test use?",
    kind: "question",
    agent: "Test agent",
  },
];

export type AttentionInboxContract = StaticContract<typeof spec> & {
  onValueChange?: (value: string | null, details: ChangeDetails) => void;
};

export type Render = (props: AttentionInboxContract, container: HTMLElement) => () => void;

const rows = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLButtonElement>(".culmen-attention-inbox__row"),
];

const opened = (root: HTMLElement) =>
  rows(root).map((row) => row.getAttribute("aria-current") === "true");

export function describeAttentionInbox(render: Render, { scripted = true } = {}) {
  const mount = describeStatic(spec, render, {}, renderMarkup(spec));

  describe("AttentionInbox", () => {
    test("is a named group with one button per request in a list", () => {
      const root = mount();
      expect(root.getAttribute("role")).toBe("group");
      expect(root.getAttribute("aria-label")).toBe("Requests for you");
      expect(rows(root).map((row) => row.parentElement!.parentElement!.localName)).toEqual([
        "ul",
        "ul",
      ]);
    });

    test("marks the open request as current, by more than the color of its text", () => {
      const root = mount();
      expect(opened(root)).toEqual([true, false]);
      const [open, other] = rows(root).map((row) => getComputedStyle(row));
      expect(open!.backgroundColor).not.toBe(other!.backgroundColor);
      expect(open!.borderColor).not.toBe(other!.borderColor);
    });

    test("says in words what kind a request is and how many runs it holds up", () => {
      const [approval, question] = rows(mount());
      expect(approval!.textContent).toContain("Approval");
      expect(approval!.textContent).toContain("2 runs wait for this");
      expect(question!.textContent).toContain("Question");
      expect(question!.textContent).not.toContain("wait");
    });

    test("has one tab stop, on the open request", () => {
      expect(rows(mount()).map((row) => row.tabIndex)).toEqual([0, -1]);
    });

    test("wraps a long title inside a narrow inbox", () => {
      const root = mount();
      root.style.inlineSize = "16rem";
      root.querySelector(".culmen-attention-inbox__title")!.textContent = "x".repeat(200);
      expect(root.scrollWidth).toBe(root.clientWidth);
    });

    test("shows a focus ring on the focused request", () => {
      const row = rows(mount())[1]!;
      row.focus({ focusVisible: true });
      expect(getComputedStyle(row).outlineStyle).toBe("solid");
    });

    test.runIf(server.browser === "chromium")(
      "shows the open request in forced colors",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const [open, other] = rows(mount()).map((row) => getComputedStyle(row).borderColor);
          expect(open).not.toBe(other);
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });

  describe.runIf(scripted)("AttentionInbox behavior", () => {
    test("arrow keys, Home and End move focus without opening a request", async () => {
      const onValueChange = vi.fn();
      const root = mount({ onValueChange });
      const [first, last] = rows(root);
      first!.focus();
      for (const [key, target] of [
        ["ArrowDown", last],
        ["ArrowDown", last],
        ["ArrowUp", first],
        ["ArrowUp", first],
        ["End", last],
        ["Home", first],
      ] as const) {
        await userEvent.keyboard(`{${key}}`);
        expect(document.activeElement).toBe(target);
        await expect.poll(() => target!.tabIndex).toBe(0);
        expect(rows(root).filter((row) => row.tabIndex === 0)).toHaveLength(1);
      }
      expect(onValueChange).not.toHaveBeenCalled();
    });

    test.each(["{Enter}", " "])("opens the focused request with the key %j", async (key) => {
      const onValueChange = vi.fn();
      const root = mount({ onValueChange });
      rows(root)[1]!.focus();
      await userEvent.keyboard(key);
      expect(onValueChange.mock.calls[0]![0]).toBe("region");
      expect(onValueChange.mock.calls[0]![1]).toMatchObject({
        reason: "item-press",
        source: "keyboard",
      });
      await expect.poll(() => opened(root)).toEqual([false, true]);
    });

    test("does not report a press on the request that is already open", async () => {
      const onValueChange = vi.fn();
      await userEvent.click(rows(mount({ onValueChange }))[0]!);
      expect(onValueChange).not.toHaveBeenCalled();
    });

    test("Tab leaves the list and returns to the open request", async () => {
      const root = mount();
      const after = root.parentElement!.appendChild(document.createElement("button"));
      rows(root)[0]!.focus();
      await userEvent.keyboard("{ArrowDown}{Tab}");
      expect(document.activeElement).toBe(after);
      await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
      expect(document.activeElement).toBe(rows(root)[0]);
    });
  });
}
