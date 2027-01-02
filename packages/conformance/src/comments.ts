import spec from "@culmen/core/specs/comments";
import type { ChangeDetails, CommentPlaces, CommentThread, ReactionChange } from "@culmen/core";
import { describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";
import { commandEnter } from "./command-enter.ts";
import { renderMarkup } from "./markup.ts";
import { describeStatic, type StaticContract } from "./static.ts";

type Address = { threadId: string; id: string };

export type CommentsContract = StaticContract<typeof spec> & {
  threads?: readonly CommentThread[];
  places?: CommentPlaces;
  submitShortcut?: "enter" | "mod+enter";
  onAdd?: (comment: { threadId: string; body: string }, details: ChangeDetails) => void;
  onEdit?: (comment: Address & { body: string }, details: ChangeDetails) => void;
  onDelete?: (comment: Address, details: ChangeDetails) => void;
  onReact?: (change: Address & ReactionChange, details: ChangeDetails) => void;
  onResolve?: (threadId: string, details: ChangeDetails) => void;
  onReopen?: (threadId: string, details: ChangeDetails) => void;
  onCurrentChange?: (threadId: string | null, details: ChangeDetails) => void;
};

export type Render = (props: CommentsContract, container: HTMLElement) => () => void;

const parts = (root: Element, name: string) => [
  ...root.querySelectorAll<HTMLElement>(`.culmen-comments__${name}`),
];

const part = (root: Element, name: string) => parts(root, name)[0]!;

const radios = (root: ParentNode) => [
  ...root.querySelectorAll<HTMLInputElement>(".culmen-comments__view input"),
];

const field = (root: Element) =>
  root.querySelector<HTMLElement>(".culmen-comments__field [role=textbox]")!;

const firstMenuItem = () => document.querySelector("[role=menuitem]");

const expectedMarkup: Render = (props, container) => {
  const dispose = renderMarkup(spec)(props, container);
  const rendered = radios(document);
  radios(container).forEach((radio, index) => {
    const shown = rendered[index];
    if (!shown) return;
    radio.name = shown.name;
    radio.toggleAttribute("checked", shown.hasAttribute("checked"));
  });
  return dispose;
};

const placesAt = (tops: Record<string, number>, left: number): CommentPlaces => ({
  boxOf: (id) => {
    const top = tops[id];
    return top === undefined ? null : { left, right: left + 10, top, bottom: top + 10 };
  },
  watch: () => () => {},
});

const topsOf = (root: Element) =>
  parts(root, "item").map((item) => Math.round(item.getBoundingClientRect().top));

export function describeComments(render: Render, { scripted = true } = {}) {
  const mount = describeStatic(spec, render, {}, expectedMarkup);

  describe("Comments", () => {
    test("names each thread by what it is about and who started it", () => {
      const names = parts(mount(), "about").map((about) => about.getAttribute("aria-label"));
      expect(names).toEqual([
        "Late figure, comment by Maya Chen",
        "Chart of money paid each month, comment by Ben Ito",
      ]);
    });

    test("marks the current thread by more than the color of its text", () => {
      const [open, other] = parts(mount(), "item").map((item) => getComputedStyle(item));
      expect(open!.borderColor).not.toBe(other!.borderColor);
      expect(open!.boxShadow).not.toBe(other!.boxShadow);
    });

    test("shows a focus ring on the name of a thread", () => {
      const about = part(mount(), "about");
      about.focus({ focusVisible: true });
      expect(getComputedStyle(about).outlineStyle).toBe("solid");
    });

    test("wraps a long word inside a narrow container", () => {
      const root = mount();
      root.parentElement!.style.inlineSize = "16rem";
      for (const name of ["author", "about", "body"])
        part(root, name).textContent = "x".repeat(200);
      expect(root.scrollWidth).toBe(root.clientWidth);
    });

    test.runIf(server.browser === "chromium")(
      "keeps the current thread visible in forced colors",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const [open, other] = parts(mount(), "item").map(
            (item) => getComputedStyle(item).borderColor,
          );
          expect(open).not.toBe(other);
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });

  describe.runIf(scripted)("Comments behavior", () => {
    test.each(["{Enter}", " "])("opens and closes a thread with %j", async (key) => {
      const onCurrentChange = vi.fn();
      const root = mount({ onCurrentChange });
      const [, about] = parts(root, "about");
      about!.focus();
      await userEvent.keyboard(key);
      expect(onCurrentChange.mock.calls[0]![0]).toBe("chart");
      expect(onCurrentChange.mock.calls[0]![1]).toMatchObject({
        reason: "item-press",
        source: "keyboard",
      });
      expect(parts(root, "about").map((other) => other.getAttribute("aria-expanded"))).toEqual([
        "false",
        "true",
      ]);
      expect(document.activeElement).toBe(about);
      await userEvent.keyboard(key);
      expect(onCurrentChange.mock.calls[1]![0]).toBeNull();
    });

    test("replies with the keyboard alone, and closes with Escape", async () => {
      const onAdd = vi.fn();
      const onCurrentChange = vi.fn();
      const root = mount({ onAdd, onCurrentChange });
      field(root).focus();
      await userEvent.keyboard("On it{Enter}");
      expect(onAdd.mock.calls[0]![0]).toEqual({ threadId: "late", body: "On it" });
      expect(onAdd.mock.calls[0]![1]).toMatchObject({ reason: "add-press", source: "keyboard" });
      field(root).dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", keyCode: 229, bubbles: true }),
      );
      expect(onCurrentChange).not.toHaveBeenCalled();
      await userEvent.keyboard("{Escape}");
      expect(onCurrentChange.mock.calls[0]![0]).toBeNull();
      expect(document.activeElement).toBe(part(root, "about"));
    });

    test("with mod+enter, Enter starts a new line in a reply", async () => {
      const onAdd = vi.fn();
      const root = mount({ onAdd, submitShortcut: "mod+enter" });
      field(root).focus();
      await userEvent.keyboard("On{Enter}it");
      expect(onAdd).not.toHaveBeenCalled();
      await userEvent.keyboard(commandEnter);
      expect(onAdd.mock.calls[0]![0]).toEqual({ threadId: "late", body: "On\nit" });
    });

    test("resolves a thread, and reopens one from the view of resolved threads", async () => {
      const onResolve = vi.fn();
      const onReopen = vi.fn();
      const root = mount({ onResolve, onReopen });
      expect(radios(root).map(({ checked }) => checked)).toEqual([true, false]);
      await userEvent.click(parts(root, "settle")[1]!);
      expect(onResolve.mock.calls[0]![0]).toBe("chart");
      await userEvent.click(radios(root)[1]!.closest("label")!);
      expect(parts(root, "about").map((about) => about.textContent)).toEqual(["Page title"]);
      expect(radios(root).map(({ checked }) => checked)).toEqual([false, true]);
      await userEvent.click(part(root, "settle"));
      expect(onReopen.mock.calls[0]![0]).toBe("title");
    });

    test("edits a comment of the person's own", async () => {
      const onEdit = vi.fn();
      const root = mount({ onEdit });
      expect(parts(root, "menu")).toHaveLength(1);
      await userEvent.click(part(root, "menu"));
      await expect.poll(firstMenuItem).not.toBeNull();
      await userEvent.click(firstMenuItem()!);
      await expect.poll(() => part(root, "edit")?.contains(document.activeElement)).toBe(true);
      await userEvent.keyboard("{Control>}a{/Control}Yes{Enter}");
      expect(onEdit.mock.calls[0]![0]).toEqual({ threadId: "late", id: "missed", body: "Yes" });
      expect(parts(root, "edit")).toEqual([]);
    });

    test("stands each thread level with its thing, in the order of the things", async () => {
      const root = mount({ places: placesAt({ late: 420, chart: 90 }, -100) });
      await expect.poll(() => topsOf(root)).toEqual([90, 420]);
      expect(parts(root, "about").map((about) => about.textContent)).toEqual([
        "Chart of money paid each month",
        "Late figure",
      ]);
    });

    test("keeps the current thread level when threads would overlap", async () => {
      const root = mount({ places: placesAt({ late: 300, chart: 290 }, -100) });
      await expect.poll(() => topsOf(root)[1]).toBe(300);
      const [first] = parts(root, "item");
      expect(first!.getBoundingClientRect().bottom).toBeLessThan(300);
    });

    test("scrolls to what a thread is about when the thread opens", async () => {
      const reveal = vi.fn();
      const threads = ["late", "chart"].map((id) => ({
        id,
        target: `${id}-target`,
        about: id,
        comments: [{ id: `${id}-comment`, author: "Maya Chen", body: "Look at this" }],
      }));
      const places = { ...placesAt({ late: 90, chart: 420 }, -100), reveal };
      const root = mount({ threads, places });
      await expect.poll(() => topsOf(root)[1]).toBe(420);
      await userEvent.click(parts(root, "body")[1]!);
      expect(reveal).toHaveBeenLastCalledWith("chart", "chart-target");
    });

    test("is a plain list when it is not beside the things", async () => {
      const root = mount({ places: placesAt({ late: 420, chart: 90 }, 20) });
      await expect.poll(() => part(root, "about").textContent).toContain("Chart");
      expect(part(root, "list").hasAttribute("data-beside")).toBe(false);
    });
  });
}
