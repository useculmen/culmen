import "@culmen/css/annotations.css";
import {
  annotatedText,
  annotationsFixture,
  describeAnnotations,
} from "@culmen/conformance/annotations";
import type { Annotation, ChangeDetails, NewAnnotation } from "@culmen/core";
import { Activity, StrictMode, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import * as lists from "./threads.tsx";
import * as buttons from "../button/button.tsx";
import { mount as mountView, mountWith } from "../story-support/mount.tsx";
import * as areas from "../text-area/text-area.tsx";
import { Annotations } from "./annotations.tsx";
import type { AnnotationsProps } from "./types.ts";

vi.mock(import("./threads.tsx"), { spy: true });
vi.mock(import("../button/button.tsx"), { spy: true });
vi.mock(import("../text-area/text-area.tsx"), { spy: true });

const paragraphs = (text: readonly string[]) => text.map((line) => <p key={line}>{line}</p>);

describeAnnotations(({ class: className, ...props }, container) =>
  mountView(
    <Annotations
      items={annotationsFixture}
      defaultCurrent="rows"
      onAdd={() => {}}
      onResolve={() => {}}
      onReopen={() => {}}
      {...props}
      className={className}
    >
      {paragraphs(annotatedText)}
    </Annotations>,
    container,
  ),
);

const note = (id: string, body = `Comment ${id}`, rest: Partial<Annotation> = {}): Annotation => ({
  id,
  author: "Maya",
  body,
  ...rest,
});

const partsOf = <E extends HTMLElement>(name: string) => [
  ...document.querySelectorAll<E>(`.culmen-annotations__${name}`),
];

const places = (rects: Iterable<DOMRect>) =>
  [...rects].map(({ left, top }) => [Math.round(left), Math.round(top)]);

let dispose = () => {};

const stay = () => {};

const mount = (
  props: Partial<AnnotationsProps> = {},
  given: Annotation[] = [note("a"), note("b")],
  content: ReactNode = paragraphs(annotatedText),
) => {
  let shown: { items: readonly Annotation[]; text: ReactNode } = {
    items: given,
    text: content,
  };
  const onAdd = vi.fn<(comment: NewAnnotation, details: ChangeDetails) => void>();
  const changing = mountWith(
    shown,
    ({ items, text }) => (
      <Annotations items={items} onAdd={onAdd} onResolve={stay} onReopen={stay} {...props}>
        {text}
      </Annotations>
    ),
    document.querySelector("main")!,
  );
  dispose = changing.dispose;
  const change = (next: Partial<typeof shown>) => {
    shown = { ...shown, ...next };
    changing.set(shown);
  };
  return {
    onAdd,
    all: partsOf,
    one: <E extends HTMLElement>(name: string) => partsOf<E>(name)[0],
    show: async (...next: Annotation[]) => {
      change({ items: next });
      await Promise.resolve();
    },
    rewrite: (...next: string[]) => {
      change({ text: paragraphs(next) });
    },
    fields: () => [...document.querySelectorAll("textarea")],
    pressComment: () => userEvent.click(partsOf("header")[0]!.querySelector("button")!),
    select: (start: number, end: number, paragraph = 0) => {
      const node = partsOf("content")[0]!.querySelectorAll("p")[paragraph]!.firstChild!;
      getSelection()!.setBaseAndExtent(node, start, node, end);
    },
  };
};

const rendered = () => ({
  settles: vi
    .mocked(buttons.Button)
    .mock.calls.filter(([{ className }]) => className?.endsWith("__settle")).length,
  headers: vi
    .mocked(buttons.Button)
    .mock.calls.filter(([{ onMouseDown }]) => onMouseDown !== undefined).length,
  lists: vi.mocked(lists.Threads).mock.calls.length,
  fields: new Set(vi.mocked(areas.TextArea).mock.calls.map(([{ value }]) => value)).size,
});

const forget = () => {
  vi.mocked(buttons.Button).mockClear();
  vi.mocked(areas.TextArea).mockClear();
  vi.mocked(lists.Threads).mockClear();
};

describe("Annotations while data changes", () => {
  beforeEach(() => {
    document.body.classList.add("culmen");
    document.body.innerHTML = "<main></main><button id='outside'>Outside</button>";
  });

  afterEach(() => {
    dispose();
    getSelection()!.removeAllRanges();
    document.body.replaceChildren();
  });

  test("keeps what is being written, and the caret, when comments arrive", async () => {
    const { pressComment, fields, show } = mount();
    await pressComment();
    await userEvent.keyboard("Half a tho");
    const [field] = fields();
    field!.setSelectionRange(4, 4);
    await show(note("z"), note("a"));
    expect(fields()).toEqual([field]);
    expect(document.activeElement).toBe(field);
    expect([field!.value, field!.selectionStart]).toEqual(["Half a tho", 4]);
  });

  test("keeps the text when adding is refused", async () => {
    const { pressComment, fields, onAdd } = mount();
    onAdd.mockImplementation((_, details) => details.cancel());
    await pressComment();
    await userEvent.keyboard("No{Control>}{Enter}{/Control}");
    expect(onAdd).toHaveBeenCalledOnce();
    expect(fields()[0]!.value).toBe("No");
  });

  test("adds a comment once while the app has not shown it", async () => {
    const { one, all, pressComment, fields, onAdd, show } = mount();
    await pressComment();
    await userEvent.keyboard("Try this");
    await userEvent.click(one("add")!);
    await userEvent.click(one("add")!, { force: true });
    expect(onAdd).toHaveBeenCalledOnce();
    expect(one("add")!.getAttribute("aria-disabled")).toBe("true");
    expect(all("saving")).toHaveLength(1);
    fields()[0]!.focus();
    await userEvent.keyboard(" again{Control>}{Enter}{/Control}");
    expect(onAdd).toHaveBeenCalledTimes(2);
    await show(note("new", "Try this again"));
    expect(fields()).toEqual([]);
  });

  test("hands over to the new comment, and back when it could not be saved", async () => {
    const { all, pressComment, fields, show } = mount();
    await pressComment();
    await userEvent.keyboard("Try this{Control>}{Enter}{/Control}");
    expect(fields()[0]!.value).toBe("Try this");
    await show(note("a"), note("new", "Try this", { saving: true }));
    expect(fields()).toEqual([]);
    expect(document.activeElement).toBe(all("item")[1]);
    expect(all("saving")).toHaveLength(1);
    await show(note("a"));
    expect(fields()[0]!.value).toBe("Try this");
    expect(document.activeElement).toBe(fields()[0]);
    expect(document.querySelector(".culmen-annotations__problem")!.textContent).toContain(
      "Not saved",
    );
    await userEvent.keyboard("{Control>}{Enter}{/Control}");
    await show(note("a"), note("saved", "Try this"));
    expect(fields()).toEqual([]);
    expect(document.activeElement).toBe(all("item")[1]);
  });

  test("sends no empty comment and gives focus back when a draft is discarded", async () => {
    const { one, pressComment, fields, onAdd } = mount();
    await pressComment();
    await userEvent.keyboard("  ");
    await userEvent.click(one("add")!);
    expect(onAdd).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(fields()[0]);
    await userEvent.click(one("discard")!);
    expect(fields()).toEqual([]);
    expect(document.activeElement).toBe(one("header")!.querySelector("button"));
  });

  test("keeps one draft per passage, and moves an empty one", async () => {
    const { one, all, select, fields } = mount();
    const comment = async () => {
      await expect.poll(() => one("control")).toBeDefined();
      await userEvent.click(one("control")!.querySelector("button")!);
    };
    select(4, 7);
    await comment();
    one("content")!.focus();
    select(0, 7);
    await comment();
    expect(fields()).toHaveLength(1);
    await userEvent.keyboard("First");
    one("content")!.focus();
    select(3, 10, 1);
    await comment();
    await userEvent.keyboard("Second");
    expect(fields().map(({ value }) => value)).toEqual(["First", "Second"]);
    expect(all("quote").map((quote) => quote.textContent)).toEqual(["The job", "a batch"]);
    await expect.poll(() => all("mark")).toHaveLength(2);
  });

  test("takes the selection that a press on the control would have lost", async () => {
    const { one, select, fields } = mount();
    select(4, 7);
    await expect.poll(() => one("control")).toBeDefined();
    const button = one("control")!.querySelector("button")!;
    button.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" }));
    getSelection()!.removeAllRanges();
    await new Promise((resolve) => setTimeout(resolve, 50));
    button.click();
    expect(fields()).toHaveLength(1);
    expect(one("quote")!.textContent).toBe("job");
  });

  test("hides the control when the selection goes, or is elsewhere", async () => {
    const { one, select } = mount();
    select(4, 7);
    await expect.poll(() => one("control")).toBeDefined();
    getSelection()!.selectAllChildren(document.getElementById("outside")!);
    await expect.poll(() => one("control")).toBeUndefined();
  });

  test("moves focus to where a resolved comment went, and never takes it from elsewhere", async () => {
    const { all, one, show } = mount();
    const button = all("settle")[0]!;
    button.focus();
    await show(note("a", "Comment a", { resolved: true }), note("b"));
    expect(document.activeElement).toBe(one("count"));
    one<HTMLDetailsElement>("resolved")!.open = true;
    all("settle").at(-1)!.focus();
    await show(note("a"), note("b"));
    expect(document.activeElement).toBe(all("item")[0]);
    await show(note("b"));
    expect(document.activeElement).toBe(all("item")[0]);
    await show();
    expect(document.activeElement).toBe(one("threads"));
    await show(note("c"));
    document.getElementById("outside")!.focus();
    await show();
    expect(document.activeElement).toBe(document.getElementById("outside"));
  });

  test("does not take focus after the person has left the comments", async () => {
    const { all, show } = mount();
    await Promise.resolve();
    all("settle")[0]!.focus();
    (document.activeElement as HTMLElement).blur();
    await Promise.resolve();
    await show(note("b"));
    expect(document.activeElement).toBe(document.body);
  });

  test("ignores a press on a comment that is being saved", async () => {
    const onResolve = vi.fn();
    const { one } = mount({ onResolve }, [note("a", "Comment", { saving: true })]);
    one("settle")!.click();
    expect(onResolve).not.toHaveBeenCalled();
    expect(one("settle")!.getAttribute("aria-disabled")).toBe("true");
  });

  test("follows a passage when the text moves, and says when it is gone", async () => {
    const passage = { start: 40, end: 50, quote: "If a batch" };
    const { all, one, rewrite } = mount({}, [note("a", "Which?", passage)]);
    await expect.poll(() => all("mark")).toHaveLength(1);
    const left = () => all("mark")[0]!.getBoundingClientRect().left;
    const before = left();
    rewrite(annotatedText[0], `Look. ${annotatedText[1]}`);
    await expect.poll(left).toBeGreaterThan(before + 10);
    expect(one("outdated")).toBeUndefined();
    rewrite("Something else.");
    await expect.poll(() => one("outdated")?.textContent).toContain("has changed");
    await expect.poll(() => all("mark")).toEqual([]);
  });

  test("keeps the marks on their words when the container is resized", async () => {
    const { all } = mount({}, [note("a", "Which?", { start: 25, end: 39 })]);
    await expect.poll(() => all("mark")).toHaveLength(1);
    document.querySelector("main")!.style.inlineSize = "8rem";
    const words = document.createRange();
    const node = all("content")[0]!.querySelector("p")!.firstChild!;
    words.setStart(node, 25);
    words.setEnd(node, 39);
    await expect
      .poll(() => places(all("mark").map((mark) => mark.getBoundingClientRect())))
      .toEqual(places(words.getClientRects()));
    expect(words.getClientRects().length).toBeGreaterThan(1);
  });

  test("opens the fold for a current comment that is resolved, and marks its passage", async () => {
    const { all, one } = mount({ defaultCurrent: "a" }, [
      note("a", "Done", { start: 4, end: 7, resolved: true }),
    ]);
    expect(one<HTMLDetailsElement>("resolved")!.open).toBe(true);
    await expect.poll(() => all("mark")).toHaveLength(1);
  });

  test("offers only what the app handles", async () => {
    dispose = mountView(
      <Annotations items={[note("a")]}>{paragraphs(annotatedText)}</Annotations>,
      document.querySelector("main")!,
    );
    expect(document.querySelectorAll("main button")).toHaveLength(0);
    expect(document.querySelector("main [tabindex='0']")).toBeNull();
  });

  test("renders only the open note for a key press, and no comment for equal data", async () => {
    const Picture = vi.fn(() => <p>A picture</p>);
    const items = [note("a"), note("b", "Comment b", { start: 0, end: 3 })];
    const { pressComment, fields, show, all } = mount({}, items, <Picture />);
    await expect.poll(() => all("mark")).toHaveLength(1);
    await pressComment();
    await expect.poll(() => fields()).toHaveLength(1);
    forget();
    expect(Picture).toHaveBeenCalled();
    Picture.mockClear();
    await userEvent.keyboard("abc");
    expect(fields()[0]!.value).toBe("abc");
    expect(rendered()).toEqual({ settles: 0, headers: 0, lists: 0, fields: 3 });
    expect(Picture).not.toHaveBeenCalled();
    forget();
    await show(...items.map((item) => ({ ...item })));
    expect(rendered()).toMatchObject({ settles: 0, fields: 0 });
    await show(items[0]!, { ...items[1]!, body: "Another" });
    expect(rendered()).toMatchObject({ settles: 1, fields: 0 });
  });

  test("leaves the resolved comments folded when the app passes them again", async () => {
    const done = note("a", "Done", { resolved: true });
    const { one, show } = mount({ current: "a" }, [done]);
    one<HTMLDetailsElement>("resolved")!.open = false;
    await show({ ...done });
    expect(one<HTMLDetailsElement>("resolved")!.open).toBe(false);
  });

  test("keeps the current comment when the app refuses another", async () => {
    const { all } = mount({ onCurrentChange: (_, details) => details.cancel() }, [
      note("a", "Which?", { start: 0, end: 3 }),
    ]);
    await userEvent.click(all("quote")[0]!);
    expect(all("quote")[0]!.getAttribute("aria-current")).toBeNull();
  });

  test("works in strict mode, and keeps a draft while it is hidden", async () => {
    const changing = mountWith(
      "visible" as "visible" | "hidden",
      (mode) => (
        <StrictMode>
          <Activity mode={mode}>
            <Annotations items={[note("a", "Which?", { start: 0, end: 3 })]} onAdd={stay}>
              {paragraphs(annotatedText)}
            </Annotations>
          </Activity>
        </StrictMode>
      ),
      document.querySelector("main")!,
    );
    dispose = changing.dispose;
    await expect.poll(() => partsOf("mark")).toHaveLength(1);
    await userEvent.click(partsOf("header")[0]!.querySelector("button")!);
    await userEvent.keyboard("Half");
    changing.set("hidden");
    changing.set("visible");
    const field = document.querySelector("textarea")!;
    expect(field.value).toBe("Half");
    await userEvent.click(partsOf("header")[0]!.querySelector("button")!);
    expect(document.activeElement).toBe(document.querySelector("textarea"));
    getSelection()!.selectAllChildren(partsOf("content")[0]!.querySelector("p")!);
    await expect.poll(() => partsOf("control")).toHaveLength(1);
    flushSync(() => partsOf("discard")[0]!.click());
    expect(document.querySelectorAll("textarea")).toHaveLength(0);
  });
});
