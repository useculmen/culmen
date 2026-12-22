import spec from "@culmen/core/specs/annotations";
import type { Annotation, ChangeDetails, NewAnnotation } from "@culmen/core";
import { describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";
import { renderMarkup } from "./markup.ts";
import { describeStatic, type StaticContract } from "./static.ts";

export const annotatedText = [
  "The job adds a column to 2 million rows.",
  "If a batch fails, the job stops.",
] as const;

const at = (quote: string) => {
  const start = annotatedText.join("").indexOf(quote);
  return { start, end: start + quote.length, quote };
};

export const annotationsFixture: readonly Annotation[] = [
  {
    id: "rows",
    author: "Maya",
    time: "10:24",
    body: "Can we do this at night?",
    ...at("2 million rows"),
  },
  {
    id: "stops",
    author: "Review agent",
    agent: true,
    time: "10:26",
    body: "Nothing tells the team.",
    ...at("the job stops"),
  },
  {
    id: "batch",
    author: "Tom",
    time: "09:50",
    body: "How large is it?",
    resolved: true,
    ...at("a batch"),
  },
];

export type AnnotationsContract = StaticContract<typeof spec> & {
  onAdd?: (comment: NewAnnotation, details: ChangeDetails) => void;
  onResolve?: (id: string, details: ChangeDetails) => void;
  onReopen?: (id: string, details: ChangeDetails) => void;
  onCurrentChange?: (id: string | null, details: ChangeDetails) => void;
};

export type Render = (props: AnnotationsContract, container: HTMLElement) => () => void;

const part = <E extends HTMLElement = HTMLElement>(root: Element, name: string) =>
  root.querySelector<E>(`.culmen-annotations__${name}`)!;

const parts = (root: Element, name: string) => [
  ...root.querySelectorAll<HTMLElement>(`.culmen-annotations__${name}`),
];

const marked = (root: Element) =>
  parts(root, "mark").map((mark) => mark.hasAttribute("data-current"));

const columns = (root: HTMLElement) =>
  getComputedStyle(part(root, "layout")).gridTemplateColumns.split(" ").length;

export function describeAnnotations(render: Render, { scripted = true } = {}) {
  const mount = describeStatic(spec, render, {}, renderMarkup(spec));

  describe("Annotations", () => {
    test("names the content and the comments", () => {
      const root = mount();
      expect(part(root, "content").getAttribute("aria-label")).toBe("Text with comments");
      expect(part(root, "panel").getAttribute("aria-label")).toBe("Comments");
    });

    test("says in words that an agent wrote a comment", () => {
      const [person, agent] = parts(mount(), "item");
      expect(person!.textContent).not.toContain("Agent");
      expect(part(agent!, "agent").textContent).toBe("Agent");
    });

    test("folds resolved comments away behind their count", () => {
      const fold = part<HTMLDetailsElement>(mount(), "resolved");
      expect(fold.open).toBe(false);
      expect(part(fold, "count").textContent).toBe("1 resolved comment");
    });

    test("puts the comments beside the content, and below it in a narrow container", () => {
      const root = mount();
      const host = root.parentElement!;
      host.style.inlineSize = "60rem";
      expect(columns(root)).toBe(2);
      host.style.inlineSize = "20rem";
      expect(columns(root)).toBe(1);
      expect(part(root, "panel").getBoundingClientRect().top).toBeGreaterThan(
        part(root, "stage").getBoundingClientRect().bottom,
      );
    });

    test("marks the current comment by more than the color of its text", () => {
      const [open, other] = parts(mount(), "item").map((item) => getComputedStyle(item));
      expect(open!.borderColor).not.toBe(other!.borderColor);
      expect(open!.boxShadow).not.toBe(other!.boxShadow);
    });

    test("shows a focus ring on the content and says how to select there", () => {
      const root = mount();
      const content = part(root, "content");
      expect(part(root, "hint").getBoundingClientRect().width).toBeLessThan(2);
      content.focus({ focusVisible: true });
      expect(getComputedStyle(content).outlineStyle).toBe("solid");
      expect(part(root, "hint").getBoundingClientRect().width).toBeGreaterThan(100);
    });

    test("wraps a long word inside a narrow container", () => {
      const root = mount();
      root.parentElement!.style.inlineSize = "16rem";
      for (const name of ["author", "quote", "body"])
        part(root, name).textContent = "x".repeat(200);
      expect(root.scrollWidth).toBe(root.clientWidth);
    });

    test.runIf(server.browser === "chromium")(
      "keeps the current comment visible in forced colors",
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

  describe.runIf(scripted)("Annotations behavior", () => {
    test("marks the passages of open comments, the current one more strongly", async () => {
      const root = mount();
      const before = part(root, "content").innerHTML;
      await expect.poll(() => marked(root)).toEqual([true, false]);
      expect(part(root, "content").innerHTML).toBe(before);
      const [mark] = parts(root, "mark");
      const line = root.querySelector("p")!.getBoundingClientRect();
      const { left, width, top, bottom } = mark!.getBoundingClientRect();
      expect(left).toBeGreaterThan(line.left + 50);
      expect(width).toBeGreaterThan(50);
      expect(Math.max(line.top - top, bottom - line.bottom)).toBeLessThan(4);
    });

    test.each(["{Enter}", " "])("shows a passage from its comment with %j", async (key) => {
      const onCurrentChange = vi.fn();
      const root = mount({ onCurrentChange });
      const quote = parts(root, "quote")[1]!;
      quote.focus();
      await userEvent.keyboard(key);
      expect(onCurrentChange.mock.calls[0]![0]).toBe("stops");
      expect(onCurrentChange.mock.calls[0]![1]).toMatchObject({
        reason: "item-press",
        source: "keyboard",
      });
      await expect.poll(() => marked(root)).toEqual([false, true]);
      expect(quote.getAttribute("aria-current")).toBe("true");
      expect(document.activeElement).toBe(quote);
    });

    test("shows a comment from its passage", async () => {
      const onCurrentChange = vi.fn();
      const root = mount({ onCurrentChange });
      await expect.poll(() => marked(root)).toHaveLength(2);
      const { left, top, width, height } = parts(root, "mark")[1]!.getBoundingClientRect();
      const content = part(root, "content").getBoundingClientRect();
      await userEvent.click(part(root, "content"), {
        position: { x: left + width / 2 - content.left, y: top + height / 2 - content.top },
      });
      expect(onCurrentChange.mock.calls[0]![0]).toBe("stops");
      expect(onCurrentChange.mock.calls[0]![1]).toMatchObject({
        reason: "passage-press",
        source: "mouse",
      });
    });

    test("comments on a passage with the keyboard alone", async () => {
      const onAdd = vi.fn();
      const root = mount({ onAdd });
      part(root, "content").focus();
      await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}{ArrowDown}");
      expect(getSelection()!.toString()).toBe(annotatedText[1]);
      await userEvent.keyboard("{Shift>}{ArrowLeft}{/Shift}{Enter}");
      const field = root.querySelector("textarea")!;
      expect(document.activeElement).toBe(field);
      await userEvent.keyboard("Then what?{Control>}{Enter}{/Control}");
      expect(onAdd.mock.calls[0]![0]).toEqual({
        body: "Then what?",
        ...at(annotatedText[1].slice(0, -1)),
      });
      expect(onAdd.mock.calls[0]![1]).toMatchObject({ reason: "add-press", source: "keyboard" });
    });

    test("leaves the arrow keys alone when nothing is selected", async () => {
      const root = mount();
      part(root, "content").focus();
      const seen = vi.fn((event: Event) => event.defaultPrevented);
      root.addEventListener("keydown", seen);
      await userEvent.keyboard("{ArrowDown}");
      expect(seen).toHaveReturnedWith(false);
    });

    test("resolves and reopens from the button of each comment", async () => {
      const onResolve = vi.fn();
      const onReopen = vi.fn();
      const root = mount({ onResolve, onReopen });
      await userEvent.click(parts(root, "settle")[1]!);
      expect(onResolve.mock.calls[0]![0]).toBe("stops");
      await userEvent.click(part(root, "count"));
      await userEvent.click(parts(root, "settle")[2]!);
      expect(onReopen.mock.calls[0]![0]).toBe("batch");
    });
  });
}
