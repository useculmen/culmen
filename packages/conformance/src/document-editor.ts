import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/document-editor";
import type { ChangeDetails, QuotedPassage } from "@culmen/core";
import type {
  DocumentChange,
  DocumentChangeReason,
  DocumentComment,
  DocumentPlace,
} from "@culmen/core/engines/document";
import type { SharedPeople, SharedText } from "@culmen/core/engines/together";
import { afterEach, describe, expect, test, vi } from "vitest";
import { server, userEvent } from "vitest/browser";
import { clipboardEvent } from "./clipboard.ts";
import { renderMarkup, structure, type Structure } from "./markup.ts";
import { expectNoAxeViolations } from "./overlay.ts";
import { documentChanges, documentText, openDocument } from "./samples/document.ts";

export interface DocumentEditorContract {
  "aria-label": string;
  class?: string;
  value?: string;
  defaultValue?: string;
  shared?: SharedText;
  people?: SharedPeople<DocumentPlace>;
  placeholder?: string;
  readOnly?: boolean;
  changes?: readonly DocumentChange[];
  resolveImage?: (src: string) => string | null;
  uploadImage?: (file: File) => Promise<string>;
  onValueChange?: (value: string, details: ChangeDetails<DocumentChangeReason>) => void;
  onKeep?: (ids: readonly string[], details: ChangeDetails) => void;
  onUndo?: (ids: readonly string[], details: ChangeDetails) => void;
  comments?: readonly DocumentComment[];
  currentComment?: string | null;
  onComment?: (passage: QuotedPassage, details: ChangeDetails) => void;
  onCommentPress?: (id: string, details: ChangeDetails) => void;
  onCommentsChange?: (comments: readonly DocumentComment[]) => void;
}

export type Render = (props: DocumentEditorContract, container: HTMLElement) => () => void;

export type RenderLive = (
  props: DocumentEditorContract,
  container: HTMLElement,
) => { update: (props: Partial<DocumentEditorContract>) => void; dispose: () => void };

export const renderDocumentEditorMarkup: Render = (props, container) =>
  renderMarkup(spec)(
    { "aria-label": props["aria-label"], ...(props.class && { class: props.class }) },
    container,
  );

const ignored = new Set([
  "style",
  "data-slot",
  "data-orientation",
  "aria-orientation",
  "translate",
]);

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(([name]) => !ignored.has(name)),
  ),
  children: node.children.map(contract),
});

const isMac = /Mac/.test(navigator.platform);
const withMod = (key: string) => (isMac ? `{Meta>}${key}{/Meta}` : `{Control>}${key}{/Control}`);

const change = (id: string, before: string, after: string): DocumentChange => ({
  id,
  before,
  after,
  by: { kind: "agent", id: "planner", name: "Planner" },
});

const paste = (field: HTMLElement, data: Record<string, string>) => {
  const transfer = new DataTransfer();
  for (const [type, text] of Object.entries(data)) transfer.setData(type, text);
  field.dispatchEvent(clipboardEvent("paste", transfer));
};

const pasteFile = (field: HTMLElement, name: string) => {
  const transfer = new DataTransfer();
  transfer.items.add(new File(["x"], name, { type: "image/png" }));
  field.dispatchEvent(clipboardEvent("paste", transfer));
};

const dot = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

const options = () =>
  [...document.querySelectorAll("[role=option]")].map(({ textContent }) => textContent);

const wordItem = (level: number, name: string) =>
  `<p style="mso-list:l0 level${level} lfo1"><span style="mso-list:Ignore">·</span>${name}</p>`;

const marked = (field: HTMLElement) =>
  [...field.querySelectorAll<HTMLElement>("[data-comment]")].map(
    (element) => `${element.dataset["comment"]}: ${element.textContent}`,
  );

const input = (label: string) =>
  vi.waitFor(() => {
    const found = [...document.querySelectorAll("label")].find(
      ({ textContent }) => textContent === label,
    )?.control;
    if (!found) throw new Error(`no ${label}`);
    return found;
  });

const named = (name: string) =>
  vi.waitFor(() => {
    const found = [
      ...document.querySelectorAll<HTMLElement>("button, [role^=menuitem], input"),
    ].find((element) => (element.getAttribute("aria-label") ?? element.textContent) === name);
    if (!found) throw new Error(`no ${name}`);
    return found;
  });

const press = async (name: string) => userEvent.click(await named(name));

const caretAfter = (field: HTMLElement, text: string) => {
  const nodes = document.createTreeWalker(field, NodeFilter.SHOW_TEXT);
  while (nodes.nextNode()) {
    const at = nodes.currentNode.textContent!.indexOf(text);
    if (at === -1) continue;
    field.focus();
    getSelection()!.collapse(nodes.currentNode, at + text.length);
    return;
  }
  throw new Error(`no ${text}`);
};

const select = (field: HTMLElement, text: string) => {
  caretAfter(field, text);
  const { focusNode, focusOffset } = getSelection()!;
  getSelection()!.setBaseAndExtent(focusNode!, focusOffset - text.length, focusNode!, focusOffset);
};

const address = () =>
  vi.waitFor(() =>
    document.querySelector<HTMLInputElement>(".culmen-document-editor__form input")!,
  );

const settled = () => new Promise((resolve) => setTimeout(resolve, 30));

const host = () => {
  const element = document.createElement("main");
  element.style.cssText =
    "inline-size: 44rem; max-inline-size: 100%; background: var(--culmen-color-bg-canvas)";
  document.body.append(element);
  return element;
};

const putCaretAfter = async (field: HTMLElement, words: string) => {
  const moved = new Promise((resolve) =>
    document.addEventListener("selectionchange", resolve, { once: true }),
  );
  caretAfter(field, words);
  await moved;
};

const caret = () => {
  const { focusNode, focusOffset } = getSelection()!;
  return focusNode!.textContent!.slice(0, focusOffset);
};

const shownPerson = (field: HTMLElement, name: string) =>
  vi.waitFor(() => {
    const found = [...field.querySelectorAll<HTMLElement>(".culmen-document-editor__person")].find(
      ({ textContent }) => textContent === name,
    );
    if (!found) throw new Error(`no ${name}`);
    return found.previousSibling?.textContent;
  });

type KeptKeys = [
  keys: string,
  changed: string,
  rewrite: (text: string) => string,
  written: string,
  block?: string,
];
const lineBreaks = [
  ["{Shift>}{Enter}{/Shift}x", "One", "One\\\nx"],
  ["{Shift>}{Enter}{/Shift}x", "- One", "- One\\\n  x"],
  ["{Enter}x", "> One", "> One\n>\n> x"],
] as const;
const headChanged = (text: string) => text.replace("# Head", "# New head");
const middleChanged = (text: string) => text.replace("Two", "Two more");
const lastChanged = (text: string) => text.replace("Last", "Last more");
const ready = async (container: HTMLElement) => {
  await vi.waitFor(
    () => expect(container.querySelector("[role=textbox][contenteditable]")).not.toBeNull(),
    { timeout: 5000 },
  );
  return {
    root: container.querySelector<HTMLElement>(".culmen-document-editor")!,
    field: container.querySelector<HTMLElement>("[role=textbox]")!,
  };
};

export function describeDocumentEditor(render: Render, renderLive?: RenderLive) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: Partial<DocumentEditorContract> = {}) => {
    const container = host();
    disposers.push(render({ "aria-label": "Notes", ...props }, container));
    return ready(container);
  };

  const live = async (props: Partial<DocumentEditorContract> = {}) => {
    const container = host();
    const seen: { value: string; details: ChangeDetails<DocumentChangeReason> }[] = [];
    const kept: { ids: readonly string[]; reason: string }[] = [];
    const undone: { ids: readonly string[]; reason: string }[] = [];
    let waiting = props.changes ?? [];
    const drop = (ids: readonly string[]) => {
      waiting = waiting.filter(({ id }) => !ids.includes(id));
      rendered.update({ changes: waiting });
    };
    const rendered = renderLive!(
      {
        "aria-label": "Notes",
        ...props,
        onValueChange: (value, details) => {
          seen.push({ value, details });
          if (props.value !== undefined) rendered.update({ value });
        },
        onKeep: (ids, { reason }) => {
          kept.push({ ids, reason });
          drop(ids);
        },
        onUndo: (ids, { reason }) => {
          undone.push({ ids, reason });
          drop(ids);
        },
      },
      container,
    );
    disposers.push(rendered.dispose);
    const parts = await ready(container);
    const text = () => seen.at(-1)?.value ?? props.value ?? props.defaultValue ?? "";
    return { ...parts, ...rendered, seen, kept, undone, text };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe("DocumentEditor", () => {
    test.runIf(renderLive && server.browser === "chromium").each([
      ["rows that wrap", []],
      ["changes to review", documentChanges],
    ] as const)(
      "keeps the caret below a toolbar with %s while it moves up",
      async (_name, changes) => {
        const lines = Array.from({ length: 60 }, (_, at) => `Line ${at}.`);
        const { root, field } = await mount({ defaultValue: lines.join("\n\n"), changes });
        const scroller = root.parentElement!;
        scroller.style.cssText += "; inline-size: 20rem; block-size: 24rem; overflow: auto";
        await putCaretAfter(field, "Line 40.");
        for (let at = 0; at < 20; at++) await userEvent.keyboard("{ArrowUp}");
        expect(caret()).toBe("Line 20.");
        const bars = root.querySelector(".culmen-document-editor__bars")!.getBoundingClientRect();
        const line = getSelection()!.focusNode!.parentElement!.getBoundingClientRect();
        expect(line.top).toBeGreaterThanOrEqual(bars.bottom);
      },
    );

    test.each(["light", "dark"])("passes axe in %s mode", async (mode) => {
      document.body.dataset.mode = mode;
      await mount({
        defaultValue: documentText,
        changes: documentChanges,
        onKeep: () => {},
        onUndo: () => {},
      });
      await expectNoAxeViolations();
    });

    test("renders the markup in the spec", async () => {
      const { root } = await mount();
      const expected = document.createElement("div");
      disposers.push(renderDocumentEditorMarkup({ "aria-label": "Notes" }, expected));
      expect(contract(structure(root))).toEqual(contract(structure(expected.firstElementChild!)));
    });

    test("defines every documented CSS variable and forwards class to the root", async () => {
      const { root } = await mount({ class: "app-class" });
      const style = getComputedStyle(root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
      expect(root.classList.contains("app-class")).toBe(true);
    });
  });

  if (!renderLive) return;

  describe("DocumentEditor editing", () => {
    test("reports typed text as Markdown and leaves the other lines as they were", async () => {
      const value = "Title\n=====\n\n* one\n* two\n\n\nLast  \nline\n";
      const { field, seen, text } = await live({ value });
      caretAfter(field, "one");
      await userEvent.keyboard(" more");
      expect(text()).toBe(value.replace("one", "one more"));
      expect(seen[0]!.details).toMatchObject({ reason: "input-change", source: "keyboard" });
    });

    test("turns Markdown typed at the start of a line or around words into formatting", async () => {
      const { field, text } = await live();
      await userEvent.click(field);
      await userEvent.keyboard("## Plan{Enter}- first{Enter}**bold** word");
      expect(field.querySelector("h2")!.textContent).toBe("Plan");
      expect(field.querySelectorAll("li")).toHaveLength(2);
      expect(text()).toBe("## Plan\n\n- first\n- **bold** word");
    });

    test("formats with the toolbar, which keeps the focus in the text", async () => {
      const { field, text } = await live({ value: "One word here" });
      select(field, "word");
      await press("Bold");
      expect(text()).toBe("One **word** here");
      expect(document.activeElement).toBe(field);
      expect((await named("Bold")).getAttribute("aria-pressed")).toBe("true");
      await userEvent.keyboard(withMod("b"));
      expect(text()).toBe("One word here");
    });

    test("changes the kind of text in a menu and goes back to the text", async () => {
      const { field, text } = await live({ value: "Steps" });
      caretAfter(field, "Steps");
      await press("Kind of text: Text");
      await press("Heading 2");
      await vi.waitFor(() => expect(document.activeElement).toBe(field));
      expect(text()).toBe("## Steps");
      await named("Kind of text: Heading 2");
    });

    test("adds, changes and removes a link, and refuses an address that runs code", async () => {
      const { field, text } = await live({ value: "Read the report" });
      select(field, "report");
      await userEvent.keyboard(withMod("k"));
      await vi.waitFor(async () => expect(document.activeElement).toBe(await address()));
      const panel = document.querySelector(".culmen-popover")!.getBoundingClientRect();
      expect(panel.top).toBeGreaterThanOrEqual(
        field.querySelector("p")!.getBoundingClientRect().bottom,
      );
      await userEvent.keyboard("javascript:alert(1){Enter}");
      expect(text()).toBe("Read the report");
      expect((await address()).getAttribute("aria-invalid")).toBe("true");
      await userEvent.fill(await address(), "https://example.com/r");
      await userEvent.keyboard("{Enter}");
      expect(text()).toBe("Read the [report](https://example.com/r)");
      await vi.waitFor(() => expect(document.activeElement).toBe(field));
      await press("Link");
      await press("Remove link");
      expect(text()).toBe("Read the report");
    });

    test("adds a table and changes its rows", async () => {
      const { field, text } = await live();
      await userEvent.click(field);
      await press("Insert a table");
      await userEvent.keyboard("Name{Tab}Seats{Enter}4");
      expect(field.querySelectorAll("tr")).toHaveLength(3);
      await press("Change the table");
      await press("Delete the row");
      expect(field.querySelectorAll("tr")).toHaveLength(2);
      expect(text()).toContain("| Name | Seats |");
    });

    test("ticks a task without touching its text", async () => {
      const { field, text } = await live({ value: "- [ ] Call Tom\n- [x] Write" });
      await userEvent.click(field.querySelector("input")!);
      expect(text()).toBe("- [x] Call Tom\n- [x] Write");
    });

    test("adds a table from the menu that / opens, in one undo step", async () => {
      const { field: page, text } = await live();
      await userEvent.click(page);
      await userEvent.keyboard("/");
      await vi.waitFor(() => expect(options()).toContain("Heading 2"));
      await userEvent.keyboard("tab");
      await vi.waitFor(() => expect(options()).toEqual(["Table"]));
      await userEvent.keyboard("{Enter}");
      expect(page.querySelectorAll("th")).toHaveLength(3);
      expect(text()).not.toContain("/");
      await userEvent.keyboard(withMod("z"));
      expect(text()).toBe("/tab");
    });

    test("leaves / alone inside a line and in code", async () => {
      const { field: page } = await live({ value: "this and\n\n```\ncode\n```\n" });
      await userEvent.click(page);
      caretAfter(page, "and");
      await userEvent.keyboard("/or");
      caretAfter(page, "code");
      await userEvent.keyboard("{Enter}/");
      await settled();
      expect(options()).toEqual([]);
    });

    test("adds an image with its description, and refuses an address it cannot show", async () => {
      const { field: page, text } = await live({ value: "" });
      await userEvent.click(page);
      await press("Image");
      await userEvent.fill(await input("Address"), "javascript:alert(1)");
      await userEvent.fill(await input("Description"), "A chart");
      await press("Add");
      await vi.waitFor(() => expect(document.body.textContent).toContain("starts with https://"));
      await userEvent.fill(await input("Address"), "https://example.com/a.png");
      await press("Add");
      expect(text()).toBe("![A chart](https://example.com/a.png)");
      await vi.waitFor(() => expect(document.activeElement).toBe(page));
    });

    test("uploads a pasted image and says when that fails", async () => {
      const uploadImage = vi
        .fn<(file: File) => Promise<string>>()
        .mockRejectedValueOnce(new Error("offline"))
        .mockResolvedValue("/files/chart.png");
      const { field: page, text } = await live({ value: "", uploadImage });
      page.focus();
      pasteFile(page, "chart.png");
      await userEvent.fill(await input("Description"), "A chart");
      await press("Add");
      await vi.waitFor(() => expect(document.body.textContent).toContain("wasn't uploaded"));
      await press("Add");
      await vi.waitFor(() => expect(text()).toBe("![A chart](/files/chart.png)"));
      expect(uploadImage.mock.calls.map(([{ name }]) => name)).toEqual(["chart.png", "chart.png"]);
    });

    test.each([
      ["while it closes", false],
      ["after it closed", true],
    ])("drops the upload of a closed panel that opens again %s", async (_, waits) => {
      const { promise, resolve } = Promise.withResolvers<string>();
      const { field: page, text } = await live({ value: "", uploadImage: () => promise });
      await userEvent.click(page);
      await press("Image");
      await input("Address");
      await userEvent.upload(
        document.querySelector<HTMLInputElement>("input[type=file]")!,
        new File(["x"], "chart.png", { type: "image/png" }),
      );
      await press("Add");
      await userEvent.keyboard("{Escape}");
      if (waits) await vi.waitFor(() => expect(document.querySelector("form")).toBeNull());
      await press("Image");
      const description = await input("Description");
      resolve("/files/chart.png");
      await settled();
      expect(text()).toBe("");
      expect(description).toBeVisible();
    });

    test("moves an image dragged inside the text when the browser adds a file of it", async () => {
      const uploadImage = vi.fn<(file: File) => Promise<string>>();
      const { field: page, text } = await live({
        value: "![Ours](/ours.png)\n\nEnd.",
        resolveImage: () => dot,
        uploadImage,
      });
      const dataTransfer = new DataTransfer();
      const drag = (type: string, target: Element) => {
        const { left, right, top, height } = target.getBoundingClientRect();
        const clientX = type === "drop" ? right - 1 : left + 1;
        const at = { clientX, clientY: top + height / 2 };
        const init = { bubbles: true, cancelable: true, dataTransfer, ...at };
        target.dispatchEvent(new DragEvent(type, init));
      };
      drag("dragstart", page.querySelector("img:not([class])")!);
      dataTransfer.items.add(new File(["x"], "ours.png", { type: "image/png" }));
      drag("drop", page.querySelector("p:last-of-type")!);
      await settled();
      expect(text()).toBe("End.![Ours](/ours.png)");
      expect(document.querySelector("input[type=file]")).toBeNull();
    });

    test("loads only the images that the app allows, and none that an agent suggests", async () => {
      const { field: page } = await live({
        value: "![Ours](/ours.png) and ![Theirs](https://example.com/b.png)\n\nEnd.",
        resolveImage: (src) => (src.startsWith("/") ? dot : null),
        changes: [change("a", "End.", "End. ![New](/new.png)")],
      });
      expect(
        [...page.querySelectorAll<HTMLImageElement>("img:not([class])")].map(({ alt }) => alt),
      ).toEqual(["Ours"]);
      expect(page.textContent).toContain("Theirs");
      expect(page.querySelector("ins")!.textContent).toContain("New");
    });

    test("reads a list pasted from Word", async () => {
      const { field: page, text } = await live({ value: "" });
      await userEvent.click(page);
      paste(page, {
        "text/html": wordItem(1, "one") + wordItem(2, "two"),
        "text/plain": "one two",
      });
      expect(text()).toBe("- one\n   - two");
    });

    test("reads pasted rich text and pasted Markdown", async () => {
      const { field, text } = await live();
      await userEvent.click(field);
      paste(field, {
        "text/html": "<h2>Goals</h2><p>Be <b>quick</b><script>bad()</script></p>",
        "text/plain": "Goals Be quick",
      });
      expect(text()).toBe("## Goals\n\nBe **quick**");
      await userEvent.keyboard("{Enter}");
      paste(field, { "text/plain": "1. one\n2. two" });
      expect(text()).toBe("## Goals\n\nBe **quick**\n\n1. one\n2. two");
    });

    test("shows every tool to a mouse on a narrow page", async () => {
      const { root } = await live();
      root.parentElement!.style.inlineSize = "18rem";
      const bar = root.querySelector("[role=toolbar]")!;
      const { right } = bar.getBoundingClientRect();
      for (const tool of bar.querySelectorAll("button"))
        expect(tool.getBoundingClientRect().right).toBeLessThanOrEqual(right);
    });

    test("lets the keyboard leave a list and reach the toolbar", async () => {
      const { root, field } = await live({ value: "- one\n- two" });
      caretAfter(field, "two");
      await userEvent.keyboard("{Alt>}{F10}{/Alt}");
      expect(document.activeElement?.closest("[role=toolbar]")).not.toBeNull();
      await userEvent.keyboard("{Escape}");
      expect(document.activeElement).toBe(field);
      await userEvent.keyboard("{Escape}{Tab}");
      expect(root.contains(document.activeElement)).toBe(false);
    });

    test("cannot be edited when it is read only", async () => {
      const { root, field, seen } = await live({ value: "- [ ] one", readOnly: true });
      expect(root.querySelector("[role=toolbar]")).toBeNull();
      expect(field.getAttribute("contenteditable")).toBe("false");
      await userEvent.click(field.querySelector("input")!);
      expect(field.querySelector("input")!.checked).toBe(false);
      expect(seen).toEqual([]);
    });
  });

  describe("DocumentEditor comments", () => {
    const value = "# Plan\n\nWe launch on Tuesday.\n\nTom calls on Tuesday too.\n";
    const day = { id: "day", quote: "Tuesday", before: "We launch on ", after: "." };
    const commented = async (props: Partial<DocumentEditorContract> = {}) => {
      const told: (readonly DocumentComment[])[] = [];
      let update: ((props: Partial<DocumentEditorContract>) => void) | undefined;
      const editor = await live({
        value,
        comments: [day],
        onCommentsChange: (comments) => {
          told.push(comments);
          update?.({ comments });
        },
        ...props,
      });
      ({ update } = editor);
      return { ...editor, told };
    };

    test("marks the passage whose surroundings fit, not the first one with its words", async () => {
      const { field, told } = await commented({
        comments: [{ id: "call", quote: "Tuesday", before: "Tom calls on ", after: " too." }, day],
        currentComment: "call",
      });
      expect(marked(field)).toEqual(["day: Tuesday", "call: Tuesday"]);
      expect(field.querySelector("mark")!.getAttribute("aria-roledescription")).toBe("commented");
      expect(field.querySelector("[data-comment][data-current]")!.parentElement!.textContent).toBe(
        "Tom calls on Tuesday too.",
      );
      expect(told).toEqual([]);
      await expectNoAxeViolations();
    });

    test("keeps a comment with its words while a person writes in and around them", async () => {
      const { field, told } = await commented();
      caretAfter(field, "We launch");
      await userEvent.keyboard(" early");
      caretAfter(field, "Tues");
      await userEvent.keyboard("!");
      expect(marked(field)).toEqual(["day: Tues!day"]);
      expect(told.at(-1)).toEqual([
        {
          id: "day",
          quote: "Tues!day",
          before: "Plan\nWe launch early on ",
          after: ".\nTom calls on Tuesday too.",
        },
      ]);
    });

    test("says that a comment lost its words, and finds them again after undo", async () => {
      const { field, told } = await commented();
      const words = field.querySelector("[data-comment]")!.firstChild!;
      field.focus();
      getSelection()!.setBaseAndExtent(words, 0, words, 7);
      await settled();
      await userEvent.keyboard("{Backspace}");
      expect(marked(field)).toEqual([]);
      expect(told.at(-1)).toMatchObject([{ id: "day", quote: "Tuesday", outdated: true }]);
      await userEvent.keyboard(withMod("z"));
      expect(marked(field)).toEqual(["day: Tuesday"]);
      expect(told.at(-1)![0]).not.toHaveProperty("outdated");
    });

    test("comments on the selection, or on the paragraph when nothing is selected", async () => {
      const onComment = vi.fn<NonNullable<DocumentEditorContract["onComment"]>>();
      const { field } = await live({ value, onComment });
      field.focus();
      const text = field.querySelector("p")!.firstChild!;
      getSelection()!.setBaseAndExtent(text, 3, text, 9);
      await settled();
      await press("Comment");
      expect(onComment.mock.lastCall![0]).toEqual({
        quote: "launch",
        before: "Plan\nWe ",
        after: " on Tuesday.\nTom calls on Tuesda",
      });
      expect(onComment.mock.lastCall![1].reason).toBe("press");
      caretAfter(field, "Tom");
      await userEvent.keyboard(
        isMac ? "{Meta>}{Alt>}m{/Alt}{/Meta}" : "{Control>}{Alt>}m{/Alt}{/Control}",
      );
      expect(onComment.mock.lastCall![0].quote).toBe("Tom calls on Tuesday too.");
      expect(onComment).toHaveBeenCalledTimes(2);
    });

    test("says which comment was pressed, also when it is read only", async () => {
      const onCommentPress = vi.fn<NonNullable<DocumentEditorContract["onCommentPress"]>>();
      const { root, field } = await commented({
        readOnly: true,
        onCommentPress,
        onComment: () => {},
      });
      await userEvent.click(field.querySelector("[data-comment]")!);
      expect(onCommentPress.mock.calls.map(([id]) => id)).toEqual(["day"]);
      expect(root.querySelector("[role=toolbar]")).toBeNull();
      expect(await named("Comment")).toBeEnabled();
    });

    test("marks a comment that has only a quote when its words occur once", async () => {
      const { field, told } = await commented({
        comments: [
          { id: "once", quote: "We launch" },
          { id: "twice", quote: "Tuesday" },
        ],
      });
      expect(marked(field)).toEqual(["once: We launch"]);
      expect(told).toEqual([
        [
          { id: "once", quote: "We launch" },
          { id: "twice", quote: "Tuesday", outdated: true },
        ],
      ]);
    });

    test("reports every comment when the app sets a value and a new comment at once", async () => {
      const { field, update, told } = await commented();
      const early = { id: "early", quote: "very early" };
      update({ value: value.replace("We launch", "We launch very early"), comments: [day, early] });
      await settled();
      expect(marked(field)).toEqual(["early: very early", "day: Tuesday"]);
      expect(told).toHaveLength(1);
      expect(told[0]).toMatchObject([
        { id: "day", before: "Plan\nWe launch very early on " },
        { id: "early", quote: "very early" },
      ]);
    });

    test("keeps typed text that the app has not stored when only the comments change", async () => {
      const container = host();
      const { update, dispose } = renderLive!({ "aria-label": "Notes", value: "" }, container);
      disposers.push(dispose);
      const { field } = await ready(container);
      await userEvent.click(field);
      await userEvent.keyboard("One plan");
      update({ comments: [{ id: "a", quote: "plan" }] });
      await settled();
      expect(marked(field)).toEqual(["a: plan"]);
      expect(field.textContent).toBe("One plan");
    });

    test("marks the words a person chose among equal lines", async () => {
      const editor: { update?: (props: Partial<DocumentEditorContract>) => void } = {};
      const { field, update } = await live({
        value: "- Owner: nobody yet\n".repeat(6),
        onComment: (passage) => editor.update?.({ comments: [{ id: "fourth", ...passage }] }),
      });
      editor.update = update;
      const text = field.querySelectorAll("p")[3]!.firstChild!;
      field.focus();
      getSelection()!.setBaseAndExtent(text, 7, text, 13);
      await settled();
      await press("Comment");
      await settled();
      expect(marked(field)).toEqual(["fourth: nobody"]);
      expect(field.querySelectorAll("p")[3]!.querySelector("[data-comment]")).not.toBeNull();
    });

    test("keeps the place of a comment when the app sets a new value", async () => {
      const { field, update } = await commented();
      update({ value: `# Plan\n\nNew first line.\n\n${value.slice(8)}` });
      await settled();
      expect(marked(field)).toEqual(["day: Tuesday"]);
      expect(field.querySelector("[data-comment]")!.parentElement!.textContent).toBe(
        "We launch on Tuesday.",
      );
    });
  });

  describe("DocumentEditor changes", () => {
    const value = "# Plan\n\nWe launch on Tuesday.\n\nTom writes the notes.\n";
    const changes = [
      change("day", "on Tuesday", "on Friday"),
      change("who", "Tom writes", "Priya writes"),
    ];

    test("shows a change in the text without changing the value", async () => {
      const { field, seen } = await live({ value, changes });
      expect(field.querySelector("del")!.textContent).toBe("Tuesday");
      expect(field.querySelector("ins")!.textContent).toBe("Friday");
      expect(seen).toEqual([]);
    });

    test("keeps its elements when the app passes equal changes again", async () => {
      const { field, update } = await live({ value, changes });
      const before = [...field.querySelectorAll("*")];
      update({ changes: structuredClone(changes) });
      await settled();
      expect(before.filter((element) => !element.isConnected)).toEqual([]);
    });

    test("keeps one change, goes to the next and undoes that one", async () => {
      const { field, text, kept, undone, root } = await live({ value, changes });
      await press("Keep: Change 1 of 2");
      expect(text()).toBe(value.replace("Tuesday", "Friday"));
      expect(kept).toEqual([{ ids: ["day"], reason: "keep-press" }]);
      await press("Undo: Change 1 of 1");
      expect(undone).toEqual([{ ids: ["who"], reason: "press" }]);
      expect(text()).toBe(value.replace("Tuesday", "Friday"));
      expect(root.querySelector("ins, del, .culmen-document-editor__review")).toBeNull();
      await vi.waitFor(() => expect(document.activeElement).toBe(field));
    });

    test("keeps every change in one undo step", async () => {
      const { field, text, kept } = await live({ value, changes });
      await press("Keep all");
      expect(kept.map(({ ids }) => ids)).toEqual([["day", "who"]]);
      expect(text()).toBe(value.replace("Tuesday", "Friday").replace("Tom", "Priya"));
      field.focus();
      await userEvent.keyboard(withMod("z"));
      expect(text()).toBe(value);
    });

    test("keeps a change near the end of a document with Windows line ends", async () => {
      const windows = "# A\r\n\r\nOne two.\r\n\r\nFive six.\r\n\r\nSeven eight.\r\n";
      const { text } = await live({ value: windows, changes: [change("a", "Seven", "7")] });
      await press("Keep: Change 1 of 1");
      expect(text()).toBe(windows.replace("Seven", "7"));
    });

    test("leaves a change waiting when Keep all takes away the text it replaces", async () => {
      const { root, text, kept } = await live({
        value: "one two three",
        changes: [change("a", "one two", "1 2"), change("b", "two three", "2 3")],
      });
      await press("Keep all");
      expect(text()).toBe("1 2 three");
      expect(kept).toEqual([{ ids: ["a"], reason: "keep-press" }]);
      await vi.waitFor(() =>
        expect(root.querySelector(".culmen-document-editor__change")!.textContent).toContain(
          "no longer there",
        ),
      );
    });

    test("keeps a change that reads the same as the text", async () => {
      const { seen, kept, root } = await live({
        value: "a *x* b",
        changes: [change("a", "*x*", "_x_")],
      });
      await press("Keep: Change 1 of 1");
      expect(kept).toEqual([{ ids: ["a"], reason: "keep-press" }]);
      expect(seen).toEqual([]);
      expect(root.querySelector(".culmen-document-editor__change")).toBeNull();
    });

    test("loses neither the typing nor the changes when a person types meanwhile", async () => {
      const { field, text } = await live({ value, changes });
      caretAfter(field, "We");
      await userEvent.keyboard(" can");
      expect(field.querySelectorAll("ins")).toHaveLength(2);
      await press("Keep all");
      expect(text()).toBe("# Plan\n\nWe can launch on Friday.\n\nPriya writes the notes.\n");
    });

    test("leaves the person's text when they edit what a change replaces", async () => {
      const { root, field, text, kept } = await live({ value, changes: changes.slice(0, 1) });
      caretAfter(field, "Tues");
      await userEvent.keyboard("{Backspace}");
      await vi.waitFor(() =>
        expect(root.querySelector(".culmen-document-editor__change")!.textContent).toContain(
          "no longer there",
        ),
      );
      expect(await named("Keep: Change 1 of 1")).toHaveProperty("disabled", true);
      await press("Undo: Change 1 of 1");
      expect(kept).toEqual([]);
      expect(text()).toBe(value.replace("Tuesday", "Tueday"));
    });

    test("undoes only what the person did after the app changes the text", async () => {
      const { field, text, update } = await live({ value });
      caretAfter(field, "We");
      await userEvent.keyboard(" may");
      update({ value: text().replace("Tom", "Sam") });
      expect(field.textContent).toContain("Sam writes");
      field.focus();
      await userEvent.keyboard(withMod("z"));
      expect(text()).toBe(value.replace("Tom", "Sam"));
    });

    test("keeps the caret and the text when the app refuses a kept change", async () => {
      const container = host();
      const onKeep = vi.fn();
      const { dispose } = renderLive(
        {
          "aria-label": "Notes",
          defaultValue: value,
          changes,
          onValueChange: (_, details) => details.cancel(),
          onKeep,
        },
        container,
      );
      disposers.push(dispose);
      const { field } = await ready(container);
      await press("Keep: Change 1 of 2");
      await settled();
      expect(onKeep).not.toHaveBeenCalled();
      expect(field.querySelector("del")!.textContent).toBe("Tuesday");
    });

    test("can be kept in a read-only document", async () => {
      const { text } = await live({ value, changes, readOnly: true });
      await press("Keep: Change 1 of 2");
      expect(text()).toBe(value.replace("Tuesday", "Friday"));
    });
  });

  const together = async (text: string) => {
    const opened = openDocument(text);
    const { shared, people } = opened.you;
    return { ...opened, ...(await live({ shared, people })) };
  };
  describe("DocumentEditor with others in the document", () => {
    test("keeps the words of both people, and Undo takes back only the person's own", async () => {
      const { field, you, tom } = await together("* Pack the boxes\n* Call\n");
      await putCaretAfter(field, "Pack");
      tom.shared.write("* Pack the boxes today\n* Call Ada\n");
      await userEvent.keyboard(" all");
      expect(tom.shared.read()).toBe("* Pack all the boxes today\n* Call Ada\n");
      await vi.waitFor(() => expect(field.textContent).toContain("Call Ada"));
      while (you.shared.canUndo()) await press("Undo typing");
      expect(tom.shared.read()).toBe("* Pack the boxes today\n* Call Ada\n");
      await userEvent.keyboard(withMod("{Shift>}z{/Shift}"));
      expect(you.shared.read()).toContain("Pack ");
    });

    test("joins what both wrote while the connection was gone", async () => {
      const { field, tom, leave, comeBack } = await together("# Plan\n\nStart on Monday.\n");
      leave();
      await putCaretAfter(field, "Monday");
      await userEvent.keyboard(" at nine");
      tom.shared.write("# Launch plan\n\nStart early on Monday.\n\nBring notes.\n");
      comeBack();
      const all = "# Launch plan\n\nStart early on Monday at nine.\n\nBring notes.\n";
      expect(tom.shared.read()).toBe(all);
      await vi.waitFor(() => expect(field.textContent).toContain("Bring notes."));
      expect(caret()).toBe("Start early on Monday at nine");
    });

    test("leaves the caret in its words while an agent writes in the same section", async () => {
      const { field, planner } = await together("## Risks\n\nCards can fail.\n");
      const passage = "Banks refuse some cards. Ask people to try once more, and then to call.";
      await putCaretAfter(field, "Cards");
      for (const word of passage.split(" ")) {
        const { read, write } = planner.shared;
        write(read().replace("\n\nCards", ` ${word}\n\nCards`));
        await userEvent.keyboard("x");
      }
      const typed = "x".repeat(passage.split(" ").length);
      expect(planner.shared.read()).toBe(`## Risks ${passage}\n\nCards${typed} can fail.\n`);
      expect(caret()).toBe(`Cards${typed}`);
    });

    test.each<KeptKeys>([
      [" x", "a block before", headChanged, "One x"],
      [" x", "the next block", middleChanged, "One x"],
      [" x", "a later block", lastChanged, "One x"],
      [" x", "every other block", (text) => headChanged(middleChanged(lastChanged(text))), "One x"],
      ["{Enter}x", "a block before", headChanged, "One\n\nx"],
      ["{Enter}x", "the next block", middleChanged, "One\n\nx"],
      [
        "{Enter}x",
        "every other block",
        (text) => headChanged(middleChanged(lastChanged(text))),
        "One\n\nx",
      ],
      [" x", "the same line", (text) => text.replace("One", "Number One"), "Number One x"],
      ...lineBreaks.flatMap(([keys, block, written]) =>
        (
          [
            ["a block before", headChanged],
            ["the next block", middleChanged],
            ["a later block", lastChanged],
            ["every other block", (text) => headChanged(middleChanged(lastChanged(text)))],
          ] as [string, (text: string) => string][]
        ).map(([name, rewrite]): KeptKeys => [keys, name, rewrite, written, block]),
      ),
      [
        "{Shift>}{Enter}{/Shift}x",
        "the same line",
        (text) => text.replace("One", "Number One"),
        "Number One\\\nx",
      ],
      [
        "{Enter}x",
        "the same quote",
        (text) => text.replace("One", "Number One"),
        "> Number One\n>\n> x",
        "> One",
      ],
    ])("keeps %j while an agent changes %s", async (keys, _, rewrite, written, block = "One") => {
      const { field, planner } = await together(`# Head\n\n${block}\n\nTwo\n\nLast\n`);
      await putCaretAfter(field, "One");
      await userEvent.keyboard(keys.slice(0, -1));
      const next = rewrite(planner.shared.read());
      planner.shared.write(next);
      await vi.waitFor(() => expect(field.textContent).toMatch(/New|more|Number/));
      await userEvent.keyboard("x");
      const old = block.replace("One", next.includes("Number") ? "Number One" : "One");
      expect(planner.shared.read()).toBe(next.replace(old, written));
    });

    test("keeps a first paragraph that is written again while an agent writes", async () => {
      const { field, planner } = await together("One\n\nLast\n");
      await putCaretAfter(field, "One");
      await userEvent.keyboard("{Backspace}{Backspace}{Backspace}");
      planner.shared.write(lastChanged(planner.shared.read()));
      await vi.waitFor(() => expect(field.textContent).toContain("more"));
      await userEvent.keyboard("x");
      expect(planner.shared.read()).toBe(`x\n\n${lastChanged("Last\n")}`);
    });

    test("a selection takes in no words that an agent writes in front of it", async () => {
      const { field, planner } = await together("One and two\n");
      await putCaretAfter(field, "One ");
      await userEvent.keyboard("{Shift>}{ArrowRight}{ArrowRight}{ArrowRight}{/Shift}");
      planner.shared.write("One more and two\n");
      await vi.waitFor(() => expect(field.textContent).toContain("more"));
      await userEvent.keyboard("x");
      expect(planner.shared.read()).toBe("One more x two\n");
    });

    test("Bold stays on for the next word while an agent writes", async () => {
      const { field, planner } = await together("One\n\nLast\n");
      await putCaretAfter(field, "One");
      await userEvent.keyboard(` ${withMod("b")}`);
      planner.shared.write(lastChanged(planner.shared.read()));
      await vi.waitFor(() => expect(field.textContent).toContain("more"));
      await userEvent.keyboard("x");
      expect(planner.shared.read()).toBe(`One **x**\n\n${lastChanged("Last\n")}`);
    });

    test("keeps the words that arrive while a person composes a letter", async () => {
      const { field, you, tom } = await together("One\n\nLast\n");
      await putCaretAfter(field, "One");
      field.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
      tom.shared.write(lastChanged(tom.shared.read()));
      await settled();
      document.execCommand("insertText", false, "x");
      await vi.waitFor(() => expect(you.shared.read()).toContain("Onex"));
      field.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
      await vi.waitFor(() => expect(field.textContent).toContain("more"));
      expect(tom.shared.read()).toBe(lastChanged("Onex\n\nLast\n"));
    });

    test("another document takes over the text, the carets and Undo", async () => {
      const { field, you, tom, update } = await together("Alpha");
      const other = openDocument("Beta");
      await putCaretAfter(field, "Alpha");
      await userEvent.keyboard("1");
      tom.pointAt("Al");
      await shownPerson(field, "Tom");
      const placeOf = ({ people }: typeof tom) =>
        people.others().find(({ id }) => id === "you")?.place ?? null;
      await vi.waitFor(() => expect(placeOf(tom)).not.toBeNull());

      update({ shared: other.you.shared, people: other.you.people });
      await vi.waitFor(() => expect(field.textContent).toBe("Beta"));
      await vi.waitFor(() => expect(placeOf(other.tom)).not.toBeNull());
      expect(placeOf(tom)).toBeNull();
      await userEvent.keyboard("{End}2");
      expect(other.tom.shared.read()).toBe("Beta2");
      await press("Undo typing");
      expect(other.tom.shared.read()).toBe("Beta");
      expect(you.shared.read()).toBe("Alpha1");
    });

    test("Undo of the browser's own menu takes back the person's words", async () => {
      const { field, you, tom } = await together("Alpha");
      await putCaretAfter(field, "Alpha");
      await userEvent.keyboard("1");
      const undo = new InputEvent("beforeinput", {
        inputType: "historyUndo",
        bubbles: true,
        cancelable: true,
      });
      field.dispatchEvent(undo);
      expect(undo.defaultPrevented).toBe(true);
      expect(tom.shared.read()).toBe("Alpha");
      expect(you.shared.canUndo()).toBe(false);
      expect(you.shared.canRedo()).toBe(true);
    });

    test("a caret stays shown when an agent changes the lines around it", async () => {
      const { field, tom, planner } = await together(
        "- [ ] first\n- [ ] middle words\n- [ ] third\n",
      );
      tom.pointAt("middle");
      await shownPerson(field, "Tom");
      planner.shared.write(planner.shared.read().replaceAll("[ ]", "[x]"));
      await vi.waitFor(() => expect(field.querySelectorAll("input:checked").length).toBe(3));
      expect(await shownPerson(field, "Tom")).toBe("middle");
    });

    test("shows where the others are, and tells them where the person is", async () => {
      const { field, you, tom } = await together("One two three\n\nLast\n");
      tom.pointAt("two");
      expect(await shownPerson(field, "Tom")).toBe("One two");
      await putCaretAfter(field, "One");
      await userEvent.keyboard(" more");
      expect(await shownPerson(field, "Tom")).toBe("One more two");
      const place = await vi.waitFor(() => {
        const there = tom.people.others().find(({ id }) => id === "you")?.place;
        expect(there && tom.shared.offsetOf(there.head)).toBe("One more".length);
        return there!;
      });
      tom.shared.write(`So ${you.shared.read()}`);
      expect(tom.shared.offsetOf(place.head)).toBe("So One more".length);
    });

    test("writes nothing that the app refuses", async () => {
      const { you, tom } = openDocument("Fixed");
      const container = host();
      const { dispose } = renderLive!(
        {
          "aria-label": "Notes",
          shared: you.shared,
          onValueChange: (_, details) => details.cancel(),
        },
        container,
      );
      disposers.push(dispose);
      const { field } = await ready(container);
      await putCaretAfter(field, "Fixed");
      await userEvent.keyboard("x");
      expect(field.textContent).toBe("Fixed");
      expect(tom.shared.read()).toBe("Fixed");
    });
  });
}
