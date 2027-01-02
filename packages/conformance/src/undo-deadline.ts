import {
  canUndo,
  sharedAnnouncer,
  translateGroup,
  undoDeadlineMessages,
  undoItem,
  undoSum,
  undoText,
  undoTime,
  type ChangeDetails,
  type UndoItem,
  type UndoState,
} from "@culmen/core";
import spec from "@culmen/core/specs/undo-deadline";
import { describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { renderMarkup } from "./markup.ts";
import { describeStatic } from "./static.ts";

export type UndoDeadlineContract = UndoState & {
  class?: string;
  children?: string;
  items?: readonly UndoItem[];
  now?: () => number;
  onUndo?: (ids: readonly string[], details: ChangeDetails) => void;
  onExtend?: (ids: readonly string[], details: ChangeDetails) => void;
};

export type Render = (props: UndoDeadlineContract, container: HTMLElement) => () => void;

const now = new Date(2026, 4, 12, 15, 8).getTime();
const minute = 60_000;

const t = translateGroup(undoDeadlineMessages);

export const renderUndoMarkup: Render = (
  { items, status, until, now: clock, description, class: className },
  container,
) => {
  const moment = undoSum(items ?? undoItem(status, until), clock?.());
  const dispose = renderMarkup(spec)(
    {
      status: moment.status,
      time: undoText(moment, t, undefined),
      deadline: undoText(moment, t, undefined, true),
      ...(description && { description }),
      ...(className && { class: className }),
    },
    container,
  );
  const root = container.lastElementChild!;
  const time = undoTime(moment);
  if (time) root.setAttribute("data-time", time);
  else root.removeAttribute("data-time");
  if (items) root.setAttribute("data-open", String(moment.ids.length));
  if (!canUndo(moment)) root.querySelector("button")!.setAttribute("aria-disabled", "true");
  return dispose;
};

const extend = (root: Element) => root.querySelector<HTMLElement>(".culmen-undo-deadline__extend");

const said = (calls: readonly unknown[][]) => calls.map(([text]) => text).filter(Boolean);

const button = (root: Element) => root.querySelector<HTMLButtonElement>("button")!;

const description = (root: Element) =>
  button(root)
    .getAttribute("aria-describedby")!
    .split(" ")
    .map((id) => document.getElementById(id)!.textContent)
    .join(" ");

export function describeUndoDeadline(render: Render, { scripted = true } = {}) {
  const mount = describeStatic<typeof spec, UndoDeadlineContract>(
    spec,
    render,
    { now: () => now, until: now + 28.5 * minute, description: "The bank then sends the money." },
    renderUndoMarkup,
  );

  const shows = (props: UndoDeadlineContract) => button(mount(props)).checkVisibility();

  describe("UndoDeadline", () => {
    test("shows the button only while the action can be undone", () => {
      expect(shows({})).toBe(true);
      expect(shows({ status: "running" })).toBe(true);
      expect(shows({ status: "failed" })).toBe(true);
      expect(shows({ status: "failed", until: now })).toBe(false);
      expect(shows({ until: now })).toBe(false);
      expect(shows({ status: "done" })).toBe(false);
      expect(shows({ status: "impossible" })).toBe(false);
    });

    test("says how many items one press undoes", () => {
      const root = mount({
        items: [
          { id: "a", until: now + 9 * minute },
          { id: "b", until: now + 4 * minute },
          { id: "c", until: now },
        ],
        description: "Each email is sent then.",
      });
      expect(button(root).checkVisibility()).toBe(true);
      expect(root.querySelector("p")!.textContent).toBe(
        "2 of 3 can still be undone · 4 minutes left · Each email is sent then.",
      );
    });

    test("describes the button with a text that does not change while the time counts down", () => {
      expect(description(mount())).toBe("Until 3:36 PM The bank then sends the money.");
      const seconds = [45, 12].map((left) => description(mount({ until: now + left * 1000 })));
      expect(seconds).toEqual(
        Array(2).fill("Less than a minute left The bank then sends the money."),
      );
    });
  });

  describe.runIf(scripted)("UndoDeadline behavior", () => {
    test("reports a press, and nothing while the undo runs", async () => {
      const onUndo = vi.fn();
      await userEvent.click(button(mount({ onUndo })));
      expect(onUndo.mock.calls[0]![0]).toEqual([]);
      expect(onUndo.mock.calls[0]![1].reason).toBe("undo-press");
      button(mount({ onUndo, status: "running" })).click();
      expect(onUndo).toHaveBeenCalledOnce();
    });

    test("ignores a press that comes after the deadline but before the text has changed", async () => {
      let time = now;
      const onUndo = vi.fn();
      const root = mount({ onUndo, now: () => time });
      time += 29 * minute;
      button(root).click();
      expect(onUndo).not.toHaveBeenCalled();
      await expect.poll(() => root.dataset.time).toBe("closed");
    });

    test("closes by itself, and keeps a focused button until the focus leaves", async () => {
      const start = Date.now();
      const onUndo = vi.fn();
      const root = mount({ onUndo, now: () => Date.now(), until: start + 700 });
      expect(root.dataset.time).toBe("soon");
      button(root).focus();
      await expect.poll(() => root.dataset.time).toBe("closed");
      expect(document.activeElement).toBe(button(root));
      await userEvent.keyboard("{Enter}");
      expect(onUndo).not.toHaveBeenCalled();
      button(root).blur();
      expect(button(root).checkVisibility()).toBe(false);
    });

    test("counts on when the clock has not moved since the last look", async () => {
      const start = Date.now();
      const clock = () => (Date.now() < start + 500 ? start : Date.now());
      const root = mount({ now: clock, until: start + 100 });
      await expect.poll(() => root.dataset.time).toBe("closed");
    });

    test.each(["idle", "failed"] as const)(
      "says that the time is over while the button has focus, when the status is %s",
      async (status) => {
        const root = mount({ status, now: () => Date.now(), until: Date.now() + 500 });
        button(root).focus();
        const say = vi.spyOn(sharedAnnouncer(), "say");
        await expect.poll(() => root.dataset.time).toBe("closed");
        await expect
          .poll(() => said(say.mock.calls))
          .toEqual([expect.stringContaining("Too late")]);
      },
    );

    test.each(["idle", "failed"] as const)(
      "says once that the last minute starts, when the status is %s",
      async (status) => {
        const until = Date.now() + 60_500;
        mount({ status, now: () => Date.now(), until, onExtend: vi.fn() });
        const say = vi.spyOn(sharedAnnouncer(), "say");
        await expect.poll(() => said(say.mock.calls), { timeout: 3000 }).toHaveLength(1);
        await new Promise((resolve) => setTimeout(resolve, 1200));
        expect(said(say.mock.calls)).toEqual([expect.stringContaining("60 seconds left")]);
      },
    );

    test("counts the items down by itself, says so under the focus and undoes only what is left", async () => {
      const onUndo = vi.fn();
      const start = Date.now();
      const root = mount({
        items: [
          { id: "a", until: start + 600 },
          { id: "b", until: start + 90_000 },
        ],
        now: () => Date.now(),
        onUndo,
      });
      const text = () => root.querySelector("p")!.textContent;
      expect(text()).toMatch(/^All 2 can be undone · 1 second left/);
      button(root).focus();
      const say = vi.spyOn(sharedAnnouncer(), "say");
      await expect.poll(text).toMatch(/^1 of 2 can still be undone · 1 minute left/);
      await expect
        .poll(() => said(say.mock.calls))
        .toEqual([expect.stringContaining("1 of 2 can still be undone")]);
      await userEvent.keyboard("{Enter}");
      expect(onUndo.mock.calls[0]![0]).toEqual(["b"]);
    });

    test("leaves out an item whose time ended before the text has changed", () => {
      let time = now;
      const onUndo = vi.fn();
      const onExtend = vi.fn();
      const items = [
        { id: "a", until: now + 2 * minute },
        { id: "b", until: now + 9 * minute },
        { id: "c", until: now + 9 * minute, status: "done" as const },
      ];
      const root = mount({ items, onUndo, onExtend, now: () => time });
      time += 3 * minute;
      button(root).click();
      extend(root)!.click();
      expect(onUndo.mock.calls[0]![0]).toEqual(["b"]);
      expect(onExtend.mock.calls[0]![0]).toEqual(["b"]);
    });

    test("shows More time only while there is a deadline to move", () => {
      const onExtend = vi.fn();
      expect(extend(mount({ onExtend }))!.checkVisibility()).toBe(true);
      const root = mount({ onExtend, status: "running" });
      expect(extend(root)!.checkVisibility()).toBe(false);
    });

    test("offers more time only when the app can give it", async () => {
      expect(extend(mount())).toBeNull();
      const onExtend = vi.fn();
      await userEvent.click(extend(mount({ onExtend }))!);
      expect(onExtend.mock.calls[0]![1].reason).toBe("extend-press");
    });
  });
}
