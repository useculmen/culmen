import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/prompt-editor";
import {
  propCases,
  type Attachment,
  type AttachmentRejection,
  type InlineCompletionProvider,
  type InlineCompletionRequest,
  type PromptOption,
  type PromptTemplate,
  type ChangeDetails,
  type PromptChoices,
  type PromptValue,
  type QueuedPrompt,
  type SpecProps,
} from "@culmen/core";
import { commandEnter, enterPress } from "./command-enter.ts";
import { drawnIcon, renderMarkup, structure, type Structure } from "./markup.ts";
import { expectNoAxeViolations as expectNoViolations } from "./overlay.ts";
import { afterEach, describe, expect, onTestFinished, test, vi } from "vitest";
import { commands as browserCommands, server, userEvent } from "vitest/browser";
import { clipboardEvent } from "./clipboard.ts";
import { canRecord, pressToSpeak, startListening } from "./voice-input.ts";
import { markSubmit } from "./prompt-input.ts";

type Source =
  | readonly PromptOption[]
  | ((query: string, signal: AbortSignal) => Promise<readonly PromptOption[]>);

export interface PromptEditorContract extends SpecProps<typeof spec> {
  "aria-label": string;
  submitLabel: string;
  placeholder?: string;
  class?: string;
  value?: PromptValue;
  defaultValue?: PromptValue;
  onValueChange?: (value: PromptValue, details: ChangeDetails) => void;
  onSubmit?: (value: PromptValue, text: string, choices: PromptChoices) => void;
  onStop?: () => void;
  queue?: readonly QueuedPrompt[];
  onQueue?: (value: PromptValue, text: string, choices: PromptChoices) => void;
  onRemoveQueued?: (id: string, details: ChangeDetails) => void;
  onEditQueued?: (id: string) => void;
  onSendQueued?: (id: string) => void;
  onQueueOrderChange?: (order: string[], details: ChangeDetails) => void;
  onSteer?: (value: PromptValue, text: string, choices: PromptChoices) => void;
  whileStreaming?: "queue" | "steer";
  submitShortcut?: "enter" | "mod+enter";
  tools?: readonly { id: string; label: string; description?: string; disabled?: boolean }[];
  activeTools?: readonly string[];
  defaultActiveTools?: readonly string[];
  onActiveToolsChange?: (ids: string[], details: ChangeDetails) => void;
  sendOptions?: readonly {
    id: string;
    label: string;
    onSelect: (value: PromptValue, text: string) => void;
  }[];
  formatting?: boolean;
  emoji?: boolean;
  history?: readonly PromptValue[];
  suggestions?: readonly string[];
  mentions?: Source;
  commands?: Source;
  templates?:
    | readonly PromptTemplate[]
    | ((query: string, signal: AbortSignal) => Promise<readonly PromptTemplate[]>);
  attachments?: readonly Attachment[];
  accept?: string;
  maxFiles?: number;
  maxFileSize?: number;
  maxPasteLength?: number;
  onAttach?: (files: File[]) => void;
  onReject?: (rejected: AttachmentRejection<File>[]) => void;
  onRemoveAttachment?: (id: string, details: ChangeDetails) => void;
  models?: readonly { value: string; label: string }[];
  model?: string;
  onModelChange?: (model: string) => void;
  efforts?: readonly { value: string; label: string; description?: string }[];
  effort?: string;
  onEffortChange?: (effort: string, details: ChangeDetails) => void;
  effortLabel?: string;
  transcribe?: (sound: Blob, duration: number) => Promise<string>;
  dictate?: (sound: AsyncIterable<Blob>, signal: AbortSignal) => AsyncIterable<string>;
  improve?: (
    request: InlineCompletionRequest,
    signal: AbortSignal,
  ) => AsyncIterable<string> | Promise<string>;
  complete?: InlineCompletionProvider;
  completionDelay?: number;
  completionLabel?: (text: string) => string;
  start?: string;
  end?: string;
}

export type Render = (props: PromptEditorContract, container: HTMLElement) => () => void;

export const renderPromptEditorMarkup: Render = ({ submitLabel, ...props }, container) => {
  const dispose = renderMarkup(spec)(props, container);
  markSubmit(container, submitLabel, props.streaming);
  if (props.streaming)
    container.querySelector(".culmen-prompt-input__submit")!.removeAttribute("aria-disabled");
  return dispose;
};

export type RenderLive = (
  props: PromptEditorContract,
  container: HTMLElement,
) => { update: (props: Partial<PromptEditorContract>) => void; dispose: () => void };

const mentions: readonly PromptOption[] = [
  { value: "ada", label: "Ada Lovelace", description: "Reviewer" },
  { value: "grace", label: "Grace Hopper", description: "Maintainer" },
];

const commands: readonly PromptOption[] = [
  { value: "fix", label: "fix", description: "Propose a fix" },
  { value: "explain", label: "explain", description: "Explain the code" },
];

const templates: readonly PromptTemplate[] = [
  {
    value: "fix",
    label: "Bug report",
    description: "Find a cause",
    text: "Why does {{what}} fail?\nSince {{when}}",
  },
  { value: "tidy", label: "Tidy up", text: "Tidy up the code." },
];

const models = [
  { value: "fast", label: "Fast" },
  { value: "deep", label: "Deep" },
];

const efforts = [
  { value: "low", label: "Low", description: "Quick answers" },
  { value: "high", label: "High", description: "Hard problems" },
];

const noChoices: PromptChoices = { attachments: [], tools: [] };

const ready = (name: string): Attachment => ({ id: name, name, size: 1000, type: "text/plain" });

const tokens: PromptValue = [
  "Ask ",
  { type: "mention", value: "ada", label: "Ada Lovelace" },
  " about ",
  { type: "mention", value: "pr-1", label: "PR 1", status: "pending" },
  " and ",
  { type: "mention", value: "alex", label: "Alex", status: "unresolved" },
];

const transfer = (files: readonly (string | File)[]) => {
  const data = new DataTransfer();
  for (const file of files)
    data.items.add(typeof file === "string" ? new File(["x"], file, { type: "text/plain" }) : file);
  return data;
};

const paste = (field: HTMLElement, data: DataTransfer | Record<string, string>) => {
  let clipboardData = data;
  if (!(data instanceof DataTransfer)) {
    clipboardData = new DataTransfer();
    for (const [type, text] of Object.entries(data)) clipboardData.setData(type, text);
  }
  field.dispatchEvent(clipboardEvent("paste", clipboardData as DataTransfer));
};

const names = (files: readonly File[]) => files.map((file) => file.name);

const plain = (value: PromptValue) =>
  value.map((segment) =>
    typeof segment === "string"
      ? segment
      : { type: segment.type, value: segment.value, label: segment.label },
  );

const ignored = new Set(["data-slot", "contenteditable"]);

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(([name]) => !ignored.has(name)),
  ),
  children: node.children.map(contract),
});

const closed = () => vi.waitFor(() => expect(listbox()).toBeNull());

const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

const label = (given: Partial<PromptEditorContract>) => (given.streaming ? "Stop" : "Send");

const host = (width = "24rem") => {
  const element = document.createElement("main");
  element.style.cssText = `inline-size: ${width}; padding-block-start: 20rem; background: var(--culmen-color-bg-canvas)`;
  document.body.append(element);
  return element;
};

const parts = (root: HTMLFormElement) => ({
  root,
  box: root.querySelector<HTMLElement>(".culmen-prompt-editor__box")!,
  field: root.querySelector<HTMLElement>(".culmen-prompt-editor__field")!,
  submit: root.querySelector<HTMLButtonElement>(".culmen-prompt-input__submit")!,
  status: root.querySelector<HTMLElement>(".culmen-prompt-editor__status"),
});

const shown = (field: HTMLElement) => field.textContent!.replaceAll("\u200b", "");

const group = (root: HTMLElement) =>
  root.querySelector<HTMLElement>(".culmen-prompt-editor__suggestions");
const buttons = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLButtonElement>(".culmen-prompt-editor__suggestions button"),
];

const listbox = () => document.querySelector<HTMLElement>("[role=listbox]");
const options = () => [...document.querySelectorAll<HTMLElement>("[role=option]")];
const optionsShow = (count: number) =>
  expect.poll(() => options().length, { timeout: 10_000 }).toBe(count);
const optionLabels = () =>
  options().map(
    (option) => option.querySelector(".culmen-prompt-editor__option-label")!.textContent,
  );

const defaults = (overrides: Partial<PromptEditorContract>): PromptEditorContract => ({
  "aria-label": "Prompt",
  submitLabel: label(overrides),
  ...overrides,
});

const typeInto = async (field: HTMLElement, text: string) => {
  if (document.activeElement !== field) await userEvent.click(field);
  await userEvent.keyboard(text);
  await frame();
};

const ghost = () => document.querySelector<HTMLElement>(".culmen-prompt-editor__completion-text");

const ghostShows = (text: string) => vi.waitFor(() => expect(ghost()?.textContent).toBe(text));

const completes = (text: string | undefined) =>
  vi.fn<(prompt: { text: string }, signal: AbortSignal) => Promise<string | undefined>>(
    async () => text,
  );

const asksFor = (complete: ReturnType<typeof completes>, text: string) =>
  vi.waitFor(() => expect(complete.mock.lastCall?.[0].text).toBe(text));

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const pickFrom = async (field: HTMLElement, typed: string) => {
  await typeInto(field, typed);
  await typeInto(field, "{Enter}");
  await closed();
};

const selects = (text: string) => vi.waitFor(() => expect(String(getSelection())).toBe(text));

const says = (status: HTMLElement | null, text: string) =>
  vi.waitFor(() => expect(status!.textContent).toBe(text));

const caretRect = () => {
  const caret = getSelection()!.getRangeAt(0);
  const rect = caret.getBoundingClientRect();
  if (rect.height > 0) return rect;
  const { endContainer: node, endOffset: offset } = caret;
  const before = document.createRange();
  if (node.nodeType === Node.TEXT_NODE && offset > 0) before.setStart(node, offset - 1);
  else
    before.setStartBefore(
      node.nodeType === Node.TEXT_NODE ? node.previousSibling! : node.childNodes[offset - 1]!,
    );
  before.setEnd(node, offset);
  const last = [...before.getClientRects()].at(-1)!;
  const rtl = getComputedStyle(caret.commonAncestorContainer.parentElement!).direction === "rtl";
  return new DOMRect(rtl ? last.left : last.right, last.top, 0, last.height);
};

const ghostStart = () => {
  const range = document.createRange();
  range.setStart(ghost()!.firstChild!, 0);
  return range.getBoundingClientRect();
};

const middle = (element: Element) => {
  const { top, height } = element.getBoundingClientRect();
  return top + height / 2;
};

const inOneRow = ({ field, submit }: { field: HTMLElement; submit: HTMLElement }) =>
  Math.abs(middle(field) - middle(submit)) < 2;

const menuItem = (name: string) =>
  vi.waitFor(() => {
    const found = [...document.querySelectorAll<HTMLElement>("[role^=menuitem]")].find((item) =>
      item.textContent!.startsWith(name),
    );
    if (!found) throw new Error(`no ${name}`);
    return found;
  });

const menuOf = (root: HTMLElement, text: string) =>
  root.querySelector<HTMLElement>(`[aria-label='Change or remove: ${text}']`)!;

const improveButton = (root: HTMLElement) =>
  root.querySelector<HTMLElement>(".culmen-prompt-editor__improve")!;

const improvement = (root: HTMLElement) =>
  root.querySelector<HTMLElement>(".culmen-prompt-editor__improvement");

const textRects = (element: Element) => {
  const range = document.createRange();
  range.selectNodeContents(element);
  return [...range.getClientRects()].filter((rect) => rect.width > 0);
};

const firstMenuItem = () =>
  vi.waitFor(
    () => {
      const found = document.querySelector<HTMLElement>("[role=menuitem]");
      if (!found) throw new Error("no menu");
      return found;
    },
    { timeout: 5000 },
  );

const numbered = (letter: string, count: number) =>
  Array.from({ length: count }, (_, index) => ({
    value: `${letter}${index}`,
    label: `${letter}${index}`,
  }));

const later =
  <T extends { value: string }>(found: readonly T[]) =>
  async (query: string) =>
    found.filter(({ value }) => value.includes(query));

const never = () => new Promise<never>(() => {});

const token = (type: string, value: string) => [{ type, value, label: value }, " "];

export function describePromptEditor(render: Render, renderLive?: RenderLive) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (overrides: Partial<PromptEditorContract> = {}) => {
    disposers.push(render(defaults(overrides), host()));
    return parts(document.querySelector<HTMLFormElement>("form.culmen-prompt-editor")!);
  };

  const live = (overrides: Partial<PromptEditorContract> = {}, width?: string) => {
    const container = host(width);
    const handle = renderLive!(defaults(overrides), container);
    disposers.push(handle.dispose);
    const found = parts(container.querySelector<HTMLFormElement>("form.culmen-prompt-editor")!);
    return { ...found, update: handle.update };
  };

  const speak = (overrides: Partial<PromptEditorContract> = {}) => {
    let next = Promise.withResolvers<string | undefined>();
    let given: AbortSignal | undefined;
    const found = live({
      async *dictate(_, signal) {
        given = signal;
        for (;;) {
          const text = await next.promise;
          if (signal.aborted) return;
          next = Promise.withResolvers();
          if (text === undefined) return;
          yield text;
        }
      },
      ...overrides,
    });
    const { root, field } = found;
    const voice = root.querySelector<HTMLElement>(".culmen-voice-input")!;
    const say = async (text: string | undefined, expected: string) => {
      next.resolve(text);
      await vi.waitFor(() => expect(shown(field)).toBe(expected));
      await frame();
    };
    const begin = async () => {
      await startListening(voice);
      await vi.waitFor(() => expect(given?.aborted).toBe(false));
    };
    return { ...found, voice, say, begin, signal: () => given! };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const cases = [{}, ...propCases(spec)];

  describe.each(["light", "dark"])("PromptEditor in %s mode", (mode) => {
    test.each(cases.map((props) => [JSON.stringify(props), props] as const))(
      "%s passes axe",
      async (_, props) => {
        document.body.dataset.mode = mode;
        mount(props);
        await expectNoViolations();
      },
    );
  });

  describe("PromptEditor spec conformance", () => {
    test.each(cases.map((props) => [JSON.stringify(props), props] as const))(
      "renders the markup in the spec with %s",
      (_, props) => {
        const { root } = mount(props);
        const expected = document.createElement("div");
        disposers.push(renderPromptEditorMarkup(defaults(props), expected));
        expect(contract(structure(root))).toEqual(contract(structure(expected.firstElementChild!)));
      },
    );

    test("marks a streaming form and an empty field", () => {
      const { root, field } = mount({ streaming: true });
      expect(root.hasAttribute("data-streaming")).toBe(true);
      expect(field.hasAttribute("data-empty")).toBe(true);
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount().root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the form and the name to the field", () => {
      const { root, field } = mount({ class: "app-composer" });
      expect(root.classList.contains("culmen-prompt-editor")).toBe(true);
      expect(root.classList.contains("app-composer")).toBe(true);
      expect(field.getAttribute("role")).toBe("textbox");
      expect(field.getAttribute("aria-multiline")).toBe("true");
      expect(field.getAttribute("aria-label")).toBe("Prompt");
    });

    test("meets the 24 by 24 CSS pixel target size", () => {
      const { width, height } = mount().submit.getBoundingClientRect();
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
    });
  });

  describe("PromptEditor in forced colors", () => {
    test.runIf(server.browser === "chromium")(
      "keeps a visible boundary on the form and the button",
      async () => {
        await browserCommands.emulateForcedColors(true);
        try {
          const { box, submit } = mount();
          for (const element of [box, submit]) {
            const style = getComputedStyle(element);
            expect(style.borderTopStyle).toBe("solid");
            expect(style.borderTopColor).not.toBe("rgba(0, 0, 0, 0)");
          }
        } finally {
          await browserCommands.emulateForcedColors(false);
        }
      },
    );
  });

  if (!renderLive) return;

  describe.each(["light", "dark"])(
    "PromptEditor with tokens, files and options in %s mode",
    (mode) => {
      test("passes axe with the menu closed and open", async () => {
        document.body.dataset.mode = mode;
        const { field } = live({
          mentions,
          commands,
          models,
          model: "fast",
          efforts,
          defaultValue: tokens,
          attachments: [ready("notes.txt"), { ...ready("chart.png"), status: "uploading" }],
          onAttach: () => {},
          onRemoveAttachment: () => {},
        });
        await expectNoViolations();
        await typeInto(field, " @");
        expect(listbox()).not.toBeNull();
        await expectNoViolations();
      });
    },
  );

  describe("PromptEditor typing and sending", () => {
    test("reports typed text, sends it with its codec text on Enter and clears the field", async () => {
      const onValueChange = vi.fn();
      const onSubmit = vi.fn();
      const { field } = live({ placeholder: "Ask anything", onValueChange, onSubmit });
      expect(field.getAttribute("aria-placeholder")).toBe("Ask anything");
      await typeInto(field, "Hello");
      expect(onValueChange).toHaveBeenLastCalledWith(
        ["Hello"],
        expect.objectContaining({ reason: "input-change" }),
      );
      await userEvent.keyboard("{Enter}");
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith(["Hello"], "Hello", noChoices);
      expect(onValueChange).toHaveBeenLastCalledWith(
        [],
        expect.objectContaining({ reason: "submit" }),
      );
      expect(field.textContent).toBe("");
      expect(field.hasAttribute("data-empty")).toBe(true);
      expect(document.activeElement).toBe(field);
    });

    test("adds a line on Shift+Enter without sending", async () => {
      const onValueChange = vi.fn();
      const onSubmit = vi.fn();
      const { field } = live({ onValueChange, onSubmit });
      await typeInto(field, "One{Shift>}{Enter}{/Shift}Two");
      expect(onValueChange).toHaveBeenLastCalledWith(
        ["One\nTwo"],
        expect.objectContaining({ reason: "input-change" }),
      );
      expect(onSubmit).not.toHaveBeenCalled();
    });

    test("ignores Enter while an input method composes", async () => {
      const onSubmit = vi.fn();
      const { field } = live({ onSubmit });
      await typeInto(field, "かな");
      for (const composing of [{ isComposing: true }, { keyCode: 229 }])
        field.dispatchEvent(
          new KeyboardEvent("keydown", { key: "Enter", bubbles: true, ...composing }),
        );
      expect(onSubmit).not.toHaveBeenCalled();
    });

    test("sends nothing empty, nothing while a file uploads or failed, and files alone once ready", async () => {
      const onSubmit = vi.fn();
      const { field, submit, update } = live({
        onSubmit,
        attachments: [{ ...ready("a.txt"), status: "uploading", progress: 0.5 }],
      });
      await typeInto(field, "   {Enter}");
      submit.click();
      expect(onSubmit).not.toHaveBeenCalled();
      update({ attachments: [{ ...ready("a.txt"), status: "failed" }] });
      await typeInto(field, "{Enter}");
      expect(onSubmit).not.toHaveBeenCalled();
      update({ attachments: [ready("a.txt")] });
      await typeInto(field, "{Enter}");
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith(["   "], "   ", {
        attachments: [ready("a.txt")],
        tools: [],
      });
    });

    test("stops a streaming reply from its button and never on Enter", async () => {
      const onSubmit = vi.fn();
      const onStop = vi.fn();
      const { field, submit } = live({ streaming: true, onSubmit, onStop });
      await typeInto(field, "Next question{Enter}");
      expect(onStop).not.toHaveBeenCalled();
      expect(field.textContent).toBe("Next question");
      expect(submit.getAttribute("aria-label")).toBe("Stop");
      expect(drawnIcon(submit)).toBe("stop");
      expect(submit.disabled).toBe(false);
      await userEvent.click(submit);
      expect(onStop).toHaveBeenCalledOnce();
      expect(onSubmit).not.toHaveBeenCalled();
    });

    test("shows a controlled value with tokens, described by type and state", () => {
      const { field } = live({ value: tokens });
      const chips = [...field.querySelectorAll<HTMLElement>("[data-token-type]")];
      expect(chips.map((chip) => chip.textContent)).toEqual([
        "Ada Lovelace mention",
        "PR 1 mention, loading",
        "Alex mention, unresolved",
      ]);
      expect(
        chips.map((chip) => [
          chip.hasAttribute("data-pending"),
          chip.hasAttribute("data-unresolved"),
        ]),
      ).toEqual([
        [false, false],
        [true, false],
        [false, true],
      ]);
    });

    test.runIf(server.browser === "chromium")(
      "keeps a visible boundary on every token in forced colors",
      async () => {
        await browserCommands.emulateForcedColors(true);
        try {
          const { field } = live({ value: tokens });
          for (const chip of field.querySelectorAll<HTMLElement>("[data-token-type]")) {
            const style = getComputedStyle(chip);
            expect(style.borderTopStyle).not.toBe("none");
            expect(style.borderTopColor).not.toBe("rgba(0, 0, 0, 0)");
          }
        } finally {
          await browserCommands.emulateForcedColors(false);
        }
      },
    );

    test("shows pending and unresolved tokens by more than color", () => {
      const { field } = live({ value: tokens });
      const [resolved, pending, unresolved] = [
        ...field.querySelectorAll<HTMLElement>("[data-token-type]"),
      ].map((chip) => ({
        border: getComputedStyle(chip).borderTopStyle,
        mark: getComputedStyle(chip.firstElementChild!, "::after").content,
      }));
      expect(resolved!.mark).toBe("none");
      expect(pending!.border).toBe("dashed");
      expect(unresolved!.border).toBe("dashed");
      expect(new Set([resolved!.mark, pending!.mark, unresolved!.mark]).size).toBe(3);
    });
  });

  describe("PromptEditor suggestions", () => {
    const suggestions = ["Summarize this thread", "Draft a reply"];
    test("offers suggestions as a named group of buttons above the field", () => {
      const { root, field } = live({ suggestions });
      expect(group(root)!.getAttribute("role")).toBe("group");
      expect(group(root)!.getAttribute("aria-label")).toBe("Suggested prompts");
      expect(buttons(root).map((button) => [button.type, button.textContent])).toEqual([
        ["button", "Summarize this thread"],
        ["button", "Draft a reply"],
      ]);
      expect(
        group(root)!.compareDocumentPosition(field) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(group(root)!.getBoundingClientRect().bottom).toBeLessThanOrEqual(
        field.getBoundingClientRect().top,
      );
    });

    test("fills the field with the chosen one, without sending, and moves focus to its end", async () => {
      const onValueChange = vi.fn();
      const onSubmit = vi.fn();
      const { root, field } = live({ suggestions, onValueChange, onSubmit });
      await userEvent.click(buttons(root)[1]!);
      await frame();
      expect(onValueChange).toHaveBeenLastCalledWith(
        ["Draft a reply"],
        expect.objectContaining({ reason: "suggestion" }),
      );
      expect(onSubmit).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(field);
      expect(group(root)).toBeNull();
      await typeInto(field, "{Control>}z{/Control}");
      expect(shown(field)).toBe("");
      expect(buttons(root)).toHaveLength(2);
      await userEvent.click(buttons(root)[1]!);
      await typeInto(field, " to Ada");
      expect(onValueChange).toHaveBeenLastCalledWith(
        ["Draft a reply to Ada"],
        expect.objectContaining({ reason: "input-change" }),
      );
    });

    test("chooses from the keyboard", async () => {
      const onValueChange = vi.fn();
      const { root, field } = live({ suggestions, onValueChange });
      buttons(root)[0]!.focus();
      await userEvent.keyboard("{Enter}");
      await frame();
      expect(onValueChange).toHaveBeenLastCalledWith(
        ["Summarize this thread"],
        expect.objectContaining({ reason: "suggestion" }),
      );
      expect(document.activeElement).toBe(field);
    });

    test("shows them only while nothing is typed or attached and no reply streams", async () => {
      const onSubmit = vi.fn();
      const { root, field, update } = live({ suggestions, onSubmit });
      await typeInto(field, " ");
      expect(group(root)).toBeNull();
      await typeInto(field, "x{Enter}");
      expect(onSubmit).toHaveBeenCalledOnce();
      expect(buttons(root)).toHaveLength(2);
      update({ attachments: [ready("a.txt")] });
      expect(group(root)).toBeNull();
      update({ attachments: [], streaming: true });
      expect(group(root)).toBeNull();
      update({ streaming: false, disabled: true });
      expect(group(root)).toBeNull();
      update({ disabled: false, suggestions: [] });
      expect(group(root)).toBeNull();
      update({ suggestions });
      expect(buttons(root)).toHaveLength(2);
    });

    test.each(["light", "dark"])("passes axe with suggestions in %s mode", async (mode) => {
      document.body.dataset.mode = mode;
      live({ suggestions, mentions, onAttach: () => {} });
      await expectNoViolations();
    });
  });

  describe("PromptEditor caret", () => {
    const quoted: PromptValue = ["> Three attempts\n\nWhy?"];

    test("stays after the draft when the app puts a quote before it", async () => {
      const onValueChange = vi.fn();
      const { field, update } = live({ onValueChange });
      await typeInto(field, "Why?");
      update({ value: quoted });
      await frame();
      await typeInto(field, "!");
      expect(onValueChange.mock.lastCall![0]).toEqual(["> Three attempts\n\nWhy?!"]);
    });

    test("goes after the draft when the app puts a quote before it and then the focus in it", async () => {
      const onValueChange = vi.fn();
      const { field, update } = live({ onValueChange });
      await typeInto(field, "Why?");
      field.blur();
      update({ value: quoted });
      field.focus();
      await frame();
      await typeInto(field, "!");
      expect(onValueChange.mock.lastCall![0]).toEqual(["> Three attempts\n\nWhy?!"]);
    });
  });

  describe("PromptEditor caret after the app changes the value", () => {
    test("moves the selection along with the draft", async () => {
      const onValueChange = vi.fn();
      const { field, update } = live({ onValueChange });
      await typeInto(field, "Why not?{ArrowLeft>1/}{Shift>}{ArrowLeft>3/}{/Shift}");
      expect(String(getSelection())).toBe("not");
      update({ value: ["> One\n\nWhy not?"] });
      await frame();
      expect(String(getSelection())).toBe("not");
      await typeInto(field, "x");
      expect(onValueChange.mock.lastCall![0]).toEqual(["> One\n\nWhy x?"]);
    });

    test("goes back to its place in the draft with the focus, also after two quotes", async () => {
      const onValueChange = vi.fn();
      const { field, update } = live({ onValueChange });
      await typeInto(field, "Why?{ArrowLeft>1/}");
      field.blur();
      getSelection()!.removeAllRanges();
      update({ value: ["> One\n\nWhy?"] });
      await frame();
      update({ value: ["> Two\n\n> One\n\nWhy?"] });
      await frame();
      field.focus();
      await frame();
      await typeInto(field, "x");
      expect(onValueChange.mock.lastCall![0]).toEqual(["> Two\n\n> One\n\nWhyx?"]);
    });

    test("stays after a quote that starts the prompt", async () => {
      const onValueChange = vi.fn();
      const { field, update } = live({ onValueChange });
      await userEvent.click(field);
      update({ value: ["> One\n\n"] });
      await frame();
      await typeInto(field, "x");
      expect(onValueChange.mock.lastCall![0]).toEqual(["> One\n\nx"]);
    });

    test("is left alone after another change, and in a field that was empty", async () => {
      const { field, update } = live();
      const caretAfter = async (...values: PromptValue[]) => {
        field.blur();
        getSelection()!.removeAllRanges();
        for (const value of values) {
          update({ value });
          await frame();
        }
        field.focus();
        await frame();
        const { focusNode, focusOffset } = getSelection()!;
        const before = document.createRange();
        before.setStart(field, 0);
        before.setEnd(focusNode!, focusOffset);
        return before.toString().replaceAll("\u200b", "");
      };
      expect(await caretAfter(["A saved draft"])).toBe("");
      expect(await caretAfter(["More: A saved draft"], ["Another draft"])).toBe("");
    });
  });

  describe("PromptEditor history", () => {
    const sent: PromptValue[] = [
      ["First question"],
      ["Ask ", { type: "mention", value: "ada", label: "Ada Lovelace" }, " again"],
    ];

    test("brings back earlier prompts from an empty field and returns to it", async () => {
      const onValueChange = vi.fn();
      const { field } = live({ history: sent, onValueChange });
      await typeInto(field, "{ArrowUp}");
      expect(shown(field)).toBe("Ask Ada Lovelace mention again");
      expect(plain(onValueChange.mock.lastCall![0])).toEqual(sent[1]);
      expect(onValueChange.mock.lastCall![1].reason).toBe("history");
      await typeInto(field, "{ArrowUp}");
      expect(shown(field)).toBe("First question");
      await typeInto(field, "{ArrowUp}");
      expect(shown(field)).toBe("First question");
      await typeInto(field, "{ArrowDown}{ArrowDown}");
      expect(shown(field)).toBe("");
      expect(onValueChange).toHaveBeenLastCalledWith(
        [],
        expect.objectContaining({ reason: "history" }),
      );
    });

    test("puts the caret at the end of a recalled prompt, and undo takes it back", async () => {
      const onValueChange = vi.fn();
      const { field } = live({ history: sent, onValueChange });
      await typeInto(field, "{ArrowUp}{ArrowUp}?");
      expect(onValueChange).toHaveBeenLastCalledWith(
        ["First question?"],
        expect.objectContaining({ reason: "input-change" }),
      );
      await typeInto(field, "{Control>}z{/Control}{Control>}z{/Control}");
      expect(shown(field)).toBe("Ask Ada Lovelace mention again");
    });

    test("keeps a draft, recalling only with the caret at its start, and restores it", async () => {
      const { field } = live({ history: sent });
      await typeInto(field, "Draft");
      await typeInto(field, "{ArrowUp}");
      expect(shown(field)).toBe("Draft");
      await typeInto(field, "{Control>}{Home}{/Control}{ArrowUp}");
      expect(shown(field)).toBe("Ask Ada Lovelace mention again");
      await typeInto(field, "{ArrowDown}");
      expect(shown(field)).toBe("Draft");
    });

    test("moves the caret in a recalled prompt once it is edited", async () => {
      const onValueChange = vi.fn();
      const { field } = live({ history: [["One\nTwo"]], onValueChange });
      await typeInto(field, "{ArrowUp}!{ArrowUp}");
      expect(shown(field)).toBe("One\nTwo!");
      await typeInto(field, "?");
      expect(onValueChange).toHaveBeenLastCalledWith(
        ["One?\nTwo!"],
        expect.objectContaining({ reason: "input-change" }),
      );
    });

    test("starts again from the newest prompt after a send", async () => {
      const onSubmit = vi.fn();
      const { field, update } = live({ history: sent, onSubmit });
      await typeInto(field, "{ArrowUp}{ArrowUp}{Enter}");
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith(
        ["First question"],
        "First question",
        noChoices,
      );
      update({ history: [...sent, ["First question"]] });
      await typeInto(field, "{ArrowUp}{ArrowUp}");
      expect(shown(field)).toBe("Ask Ada Lovelace mention again");
    });

    test("leaves the arrow keys to open options and to an input method", async () => {
      const { field } = live({ history: sent, mentions });
      await typeInto(field, "@{ArrowDown}");
      expect(field.getAttribute("aria-activedescendant")).toBe(options()[1]!.id);
      await typeInto(field, "{ArrowUp}");
      expect(field.getAttribute("aria-activedescendant")).toBe(options()[0]!.id);
      expect(shown(field)).toBe("@");
      await typeInto(field, "{Escape}{Backspace}");
      const key = new KeyboardEvent("keydown", {
        key: "ArrowUp",
        isComposing: true,
        bubbles: true,
        cancelable: true,
      });
      field.dispatchEvent(key);
      expect(key.defaultPrevented).toBe(false);
      expect(shown(field)).toBe("");
    });

    test("leaves the arrow keys alone while a completion shows", async () => {
      const { field } = live({
        history: sent,
        complete: completes(" today?"),
        completionDelay: 0,
      });
      await typeInto(field, "{ArrowUp}");
      await ghostShows(" today?");
      await typeInto(field, "{ArrowDown}");
      expect(shown(field)).toBe("Ask Ada Lovelace mention again");
      expect(ghost()?.textContent).toBe(" today?");
    });

    test("does nothing without earlier prompts", async () => {
      const onValueChange = vi.fn();
      const { field } = live({ onValueChange });
      await typeInto(field, "{ArrowUp}{ArrowDown}");
      expect(onValueChange).not.toHaveBeenCalled();
    });
  });

  describe("PromptEditor options", () => {
    test("inserts a mention from the keyboard without sending, and names the list", async () => {
      const onValueChange = vi.fn();
      const onSubmit = vi.fn();
      const { field, status } = live({ mentions, commands, onValueChange, onSubmit });
      await typeInto(field, "Ask @");
      expect(listbox()!.getAttribute("aria-label")).toBe("Mentions");
      expect(optionLabels()).toEqual(["Ada Lovelace", "Grace Hopper"]);
      expect(field.getAttribute("aria-controls")).toBe(listbox()!.id);
      await vi.waitFor(() =>
        expect(status!.textContent).toBe("2 options. Up and Down to choose, Enter to insert."),
      );
      await userEvent.keyboard("hop");
      await frame();
      expect(optionLabels()).toEqual(["Grace Hopper"]);
      expect(options()[0]!.getAttribute("aria-selected")).toBe("true");
      await vi.waitFor(() => expect(status!.textContent).toBe("1 option. Enter to insert it."));
      await typeInto(field, "{Enter}");
      await closed();
      expect(onSubmit).not.toHaveBeenCalled();
      await typeInto(field, "now{Enter}");
      expect(plain(onSubmit.mock.calls[0]![0])).toEqual([
        "Ask ",
        { type: "mention", value: "grace", label: "Grace Hopper" },
        " now",
      ]);
      expect(onSubmit.mock.calls[0]![1]).toBe("Ask [@Grace Hopper](mention:grace) now");
    });

    test("moves through options with the arrow keys and inserts with Tab", async () => {
      const onValueChange = vi.fn();
      const { field } = live({ mentions, onValueChange });
      await typeInto(field, "@{ArrowDown}");
      expect(field.getAttribute("aria-activedescendant")).toBe(options()[1]!.id);
      await typeInto(field, "{Tab}");
      expect(plain(onValueChange.mock.lastCall![0])).toEqual([
        { type: "mention", value: "grace", label: "Grace Hopper" },
        " ",
      ]);
    });

    test("inserts a mention picked with the pointer and keeps focus in the field", async () => {
      const onValueChange = vi.fn();
      const { field } = live({ mentions, onValueChange });
      await typeInto(field, "@");
      await userEvent.click(options()[0]!);
      await frame();
      expect(plain(onValueChange.mock.lastCall![0])).toEqual([
        { type: "mention", value: "ada", label: "Ada Lovelace" },
        " ",
      ]);
      await closed();
      expect(document.activeElement).toBe(field);
    });

    test("offers commands only at the start of a line", async () => {
      const onValueChange = vi.fn();
      const { field } = live({ commands, onValueChange });
      await typeInto(field, "ask /fi");
      await closed();
      await typeInto(field, "{Shift>}{Enter}{/Shift}/fi");
      expect(listbox()!.getAttribute("aria-label")).toBe("Commands");
      expect(optionLabels()).toEqual(["fix"]);
      await typeInto(field, "{Enter}");
      expect(plain(onValueChange.mock.lastCall![0])).toEqual([
        "ask /fi\n",
        { type: "command", value: "fix", label: "fix" },
        " ",
      ]);
    });

    test("closes the options on Escape, after which Enter sends the typed text", async () => {
      const onSubmit = vi.fn();
      const { field } = live({ mentions, onSubmit });
      await typeInto(field, "@ad");
      expect(listbox()).not.toBeNull();
      await typeInto(field, "{Escape}");
      await closed();
      await typeInto(field, "{Enter}");
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith(["@ad"], "@ad", noChoices);
    });

    test("speaks the option count once typing pauses, not on every keystroke", async () => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
      onTestFinished(() => void vi.useRealTimers());
      const { field, status } = live({ mentions });
      for (const key of ["@", "h"]) {
        await typeInto(field, key);
        vi.advanceTimersByTime(300);
        await frame();
        expect(status!.textContent).toBe("");
      }
      vi.advanceTimersByTime(100);
      await frame();
      expect(status!.textContent).toBe("1 option. Enter to insert it.");
    });

    test("shows at most eight options in a popup that does not scroll", async () => {
      const many = Array.from({ length: 40 }, (_, index) => ({
        value: `file-${index}`,
        label: `file-${index}.ts`,
        description: `src/file-${index}.ts`,
      }));
      const { field, status } = live({ mentions: many });
      await typeInto(field, "@");
      expect(options()).toHaveLength(8);
      await vi.waitFor(() =>
        expect(status!.textContent).toBe("8 options. Up and Down to choose, Enter to insert."),
      );
      const popup = listbox()!.closest<HTMLElement>(".culmen-prompt-editor__menu")!;
      expect(popup.scrollHeight).toBeLessThanOrEqual(popup.clientHeight);
      for (const option of options())
        expect(option.getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
    });

    test("loads options for the typed query and aborts stale loads", async () => {
      const signals: AbortSignal[] = [];
      const load = vi.fn((query: string, signal: AbortSignal) => {
        signals.push(signal);
        return new Promise<readonly PromptOption[]>((resolve) => {
          if (query === "gr")
            resolve(mentions.filter(({ label: name }) => name.toLowerCase().includes(query)));
        });
      });
      const { field } = live({ mentions: load });
      await typeInto(field, "@g");
      await vi.waitFor(() => expect(load).toHaveBeenLastCalledWith("g", expect.any(AbortSignal)));
      expect(signals.at(-1)!.aborted).toBe(false);
      await typeInto(field, "r");
      await vi.waitFor(() => expect(optionLabels()).toEqual(["Grace Hopper"]));
      expect(load).toHaveBeenLastCalledWith("gr", expect.any(AbortSignal));
      expect(signals.slice(0, -1).every((signal) => signal.aborted)).toBe(true);
    });
  });

  describe("PromptEditor templates", () => {
    test("lists templates in a group after the commands, or alone", async () => {
      const { field } = live({ commands, templates });
      await typeInto(field, "/");
      expect(listbox()!.getAttribute("aria-label")).toBe("Commands");
      expect(optionLabels()).toEqual(["fix", "explain", "Bug report", "Tidy up"]);
      const heading = listbox()!.querySelector("[role=group]")!.getAttribute("aria-labelledby");
      expect(document.getElementById(heading!)!.textContent).toBe("Templates");
      await expectNoViolations();
      await typeInto(field, "tid");
      expect(optionLabels()).toEqual(["Tidy up"]);
      await typeInto(field, "{Escape}");
      await closed();
      const other = live({ templates });
      await typeInto(other.field, "/");
      expect(listbox()!.getAttribute("aria-label")).toBe("Templates");
      expect(listbox()!.querySelector("[role=group]")).toBeNull();
      expect(optionLabels()).toEqual(["Bug report", "Tidy up"]);
    });

    test("fills the field in one undo step, selects the first blank and counts the rest", async () => {
      const onValueChange = vi.fn();
      const { field, status } = live({ commands, templates, onValueChange });
      await pickFrom(field, "/bug");
      expect(onValueChange.mock.lastCall![0]).toEqual([templates[0]!.text]);
      await selects("{{what}}");
      await says(status, "2 blanks left");
      await typeInto(field, "the upload");
      expect(onValueChange.mock.lastCall![0]).toEqual([
        "Why does the upload fail?\nSince {{when}}",
      ]);
      await says(status, "1 blank left");
      await typeInto(field, "{Control>}{End}{/Control}{Backspace>8/}");
      await says(status, "No blanks left");
    });

    test("takes a template back with one undo", async () => {
      const onValueChange = vi.fn();
      const { field, status } = live({ templates, onValueChange });
      await pickFrom(field, "/bug");
      await says(status, "2 blanks left");
      await typeInto(field, "{Control>}z{/Control}");
      expect(onValueChange.mock.lastCall![0]).toEqual(["/bug"]);
      await frame();
      expect(status!.textContent).not.toBe("2 blanks left");
      await pause(500);
      expect(status!.textContent).not.toBe("No blanks left");
    });

    test("keeps the lines around it, and says what a template without blanks put in", async () => {
      const onValueChange = vi.fn();
      const { field, status } = live({
        templates,
        onValueChange,
        defaultValue: ["Hi {{you}} ", { type: "mention", value: "ada", label: "Ada" }],
      });
      await typeInto(field, "{Control>}{End}{/Control}{Shift>}{Enter}{/Shift}");
      await pickFrom(field, "/bug");
      await selects("{{what}}");
      await says(status, "3 blanks left");
      await typeInto(field, "{Control>}{End}{/Control}{Shift>}{Enter}{/Shift}");
      await pickFrom(field, "/tidy");
      await says(status, "Inserted Tidy up");
      expect(plain(onValueChange.mock.lastCall![0])).toEqual([
        "Hi {{you}} ",
        { type: "mention", value: "ada", label: "Ada" },
        `\n${templates[0]!.text}\nTidy up the code.`,
      ]);
    });

    test("leaves the field alone when the app refuses the change", async () => {
      const { field, status, update } = live({ templates });
      await typeInto(field, "/bug");
      update({ onValueChange: (_: PromptValue, details: ChangeDetails) => details.cancel() });
      await typeInto(field, "{Enter}");
      await closed();
      await pause(500);
      expect(shown(field)).toBe("/bug");
      expect(status!.textContent).toBe("");
    });

    test("selects no blank once the app has put in other text", async () => {
      const editor = live({
        templates,
        onValueChange: ([text]: PromptValue) => {
          if (text === templates[0]!.text)
            queueMicrotask(() => editor.update({ value: ["Ask {{who}} first"] }));
        },
      });
      await pickFrom(editor.field, "/bug");
      await pause(100);
      expect(shown(editor.field)).toBe("Ask {{who}} first");
      expect(String(getSelection())).toBe("");
    });

    test("selects no blank once the focus is somewhere else", async () => {
      const other = document.createElement("input");
      const { field } = live({
        templates,
        onValueChange: ([text]: PromptValue) => {
          if (text === templates[0]!.text) queueMicrotask(() => other.focus());
        },
      });
      document.body.append(other);
      await pickFrom(field, "/bug");
      await pause(100);
      expect(document.activeElement).toBe(other);
      expect(String(getSelection())).toBe("");
    });

    test("scrolls to the first blank", async () => {
      const text = `${"A line\n".repeat(40)}Ask {{who}}`;
      const { field } = live({ templates: [{ value: "long", label: "Long", text }] });
      await pickFrom(field, "/long");
      await selects("{{who}}");
      const blank = getSelection()!.getRangeAt(0).getBoundingClientRect();
      const box = field.getBoundingClientRect();
      expect(blank.top).toBeGreaterThanOrEqual(box.top);
      expect(blank.bottom).toBeLessThanOrEqual(box.bottom);
    });

    test("goes on counting the blanks around a template without any", async () => {
      const { field, status } = live({ templates, defaultValue: [] });
      await pickFrom(field, "/bug");
      await says(status, "2 blanks left");
      await typeInto(field, "{Control>}{End}{/Control}{Shift>}{Enter}{/Shift}");
      await pickFrom(field, "/tidy");
      await says(status, "Inserted Tidy up");
      await typeInto(field, "{Control>}{Home}{/Control}{ArrowRight>9/}{Delete>8/}");
      await says(status, "1 blank left");
    });

    test("sends a prompt with blanks left, and then says nothing about them", async () => {
      const onSubmit = vi.fn();
      const { field, status } = live({ templates, onSubmit });
      await pickFrom(field, "/bug");
      await says(status, "2 blanks left");
      await typeInto(field, "{Enter}");
      const { text } = templates[0]!;
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith([text], text, noChoices);
      await pause(500);
      expect(status!.textContent).toBe("");
    });

    test("loads templates for the typed query, drops late ones and keeps the commands", async () => {
      const waiting = new Map<string, (found: readonly PromptTemplate[]) => void>();
      const signals = new Map<string, AbortSignal>();
      const load = vi.fn((query: string, signal: AbortSignal) => {
        signals.set(query, signal);
        if (query === "fix") return Promise.reject(new Error("Offline"));
        return new Promise<readonly PromptTemplate[]>((resolve) => waiting.set(query, resolve));
      });
      const { field } = live({ commands, templates: load });
      await typeInto(field, "/");
      await vi.waitFor(() => expect(waiting.has("")).toBe(true));
      await typeInto(field, "f");
      await vi.waitFor(() => expect(waiting.has("f")).toBe(true));
      expect(signals.get("")!.aborted).toBe(true);
      waiting.get("")!([templates[1]!]);
      waiting.get("f")!([templates[0]!]);
      await vi.waitFor(() => expect(optionLabels()).toEqual(["fix", "Bug report"]));
      await typeInto(field, "ix");
      await vi.waitFor(() => expect(load).toHaveBeenLastCalledWith("fix", expect.anything()));
      await vi.waitFor(() => expect(optionLabels()).toEqual(["fix"]));
    });
  });

  describe("PromptEditor lists while a person types on", () => {
    const three = numbered("c", 3);
    const forms = numbered("t", 3).map((option) => ({ ...option, text: `${option.value} text` }));
    const mixes: [string, Partial<PromptEditorContract>][] = [
      ["listed commands and templates", { commands: three, templates: forms }],
      ["ten commands and one template", { commands: numbered("c", 10), templates: [forms[2]!] }],
      ["listed commands and loaded templates", { commands: three, templates: later(forms) }],
      ["loaded commands and listed templates", { commands: later(three), templates: forms }],
      ["loaded commands and templates", { commands: later(three), templates: later(forms) }],
      ["loaded commands alone", { commands: later(three) }],
      ["listed commands and templates that never load", { commands: three, templates: never }],
      ["commands that never load and listed templates", { commands: never, templates: forms }],
    ];

    describe.each(mixes)("with %s", (_, sources) => {
      const wanted = [
        ["c2", token("command", "c2"), sources.commands && sources.commands !== never],
        ["t2", ["t2 text"], sources.templates && sources.templates !== never],
      ] as const;

      test.each(wanted.filter(([, , isOffered]) => isOffered))(
        "Enter and Tab right after /%s insert it",
        async (typed, inserted) => {
          for (const key of ["{Enter}", "{Tab}"]) {
            const onValueChange = vi.fn();
            const onSubmit = vi.fn();
            const { field } = live({ ...sources, onValueChange, onSubmit });
            await typeInto(field, "/");
            const first = typed.replace("2", sources.templates?.length === 1 ? "2" : "0");
            await vi.waitFor(() => expect(optionLabels()).toContain(typed === "c2" ? "c0" : first));
            await userEvent.keyboard(`${typed}${key}`);
            await closed();
            expect(plain(onValueChange.mock.lastCall![0])).toEqual(inserted);
            expect(onSubmit).not.toHaveBeenCalled();
          }
        },
      );

      test("Enter inserts nothing when nothing matches", async () => {
        const onValueChange = vi.fn();
        const { field } = live({ ...sources, onValueChange });
        await typeInto(field, "/");
        await vi.waitFor(() => expect(options().length).toBeGreaterThan(0));
        await userEvent.keyboard("zz{Enter}");
        await frame();
        const typed = onValueChange.mock.calls.flatMap(([value]) => plain(value));
        expect(typed.every((part) => typeof part === "string" && /^\/z*$/.test(part))).toBe(true);
      });
    });

    test("Enter right after @ and a name inserts a loaded mention", async () => {
      const onValueChange = vi.fn();
      const { field } = live({ mentions: later(numbered("m", 3)), onValueChange });
      await typeInto(field, "@");
      await vi.waitFor(() => expect(optionLabels()).toEqual(["m0", "m1", "m2"]));
      await userEvent.keyboard("m2{Enter}");
      await closed();
      expect(plain(onValueChange.mock.lastCall![0])).toEqual(token("mention", "m2"));
    });

    test("shows a listed command past the eighth as soon as it matches", async () => {
      const { field } = live({ commands: numbered("c", 12), templates: never });
      await typeInto(field, "/");
      expect(optionLabels()).toHaveLength(8);
      await typeInto(field, "c11");
      expect(optionLabels()).toEqual(["c11"]);
      await typeInto(field, "{Backspace>3/}");
      expect(optionLabels()).toHaveLength(8);
    });

    test("shows what a source answers even when it does not hold the typed words", async () => {
      const { field } = live({
        commands: three,
        templates: (query) => Promise.resolve(query === "late" ? forms : []),
      });
      await typeInto(field, "/late");
      await vi.waitFor(() => expect(optionLabels()).toEqual(["t0", "t1", "t2"]));
    });

    test("keeps the option a person moved to when templates arrive", async () => {
      const found = Promise.withResolvers<readonly PromptTemplate[]>();
      const { field } = live({ commands: three, templates: () => found.promise });
      await typeInto(field, "/{ArrowDown}");
      await pause(200);
      found.resolve(forms);
      await vi.waitFor(() => expect(optionLabels()).toEqual(["c0", "c1", "c2", "t0", "t1", "t2"]));
      await frame();
      const selected = options().filter(
        (option) => option.getAttribute("aria-selected") === "true",
      );
      expect(selected.map((option) => option.textContent)).toEqual(["c1"]);
      expect(field.getAttribute("aria-activedescendant")).toBe(selected[0]!.id);
    });

    test("follows a list that the app changes while it is open", async () => {
      const { field, update } = live({ commands: three, templates: forms.slice(0, 1) });
      await typeInto(field, "/");
      expect(optionLabels()).toEqual(["c0", "c1", "c2", "t0"]);
      update({ templates: forms });
      await vi.waitFor(() => expect(optionLabels()).toEqual(["c0", "c1", "c2", "t0", "t1", "t2"]));
    });

    test("tells a command named group from the templates", async () => {
      const { field } = live({ commands: [{ value: "group", label: "group" }], templates: forms });
      await typeInto(field, "/");
      expect(optionLabels()).toEqual(["group", "t0", "t1", "t2"]);
      await typeInto(field, "g");
      expect(optionLabels()).toEqual(["group"]);
    });
  });

  describe("PromptEditor files", () => {
    const attachLimits = {
      accept: ".txt,image/*",
      maxFiles: 3,
      maxFileSize: 2000,
    };

    test("checks picked, dropped and pasted files and says why it turned some away", async () => {
      const onAttach = vi.fn();
      const onReject = vi.fn();
      const { root, field, update } = live({ ...attachLimits, onAttach, onReject });
      const error = () => root.querySelector(".culmen-prompt-input__error");
      const picker = root.querySelector<HTMLInputElement>(".culmen-prompt-input__picker")!;
      picker.files = transfer(["a.txt", "run.exe"]).files;
      picker.dispatchEvent(new Event("change", { bubbles: true }));
      expect(names(onAttach.mock.lastCall![0])).toEqual(["a.txt"]);
      await vi.waitFor(() =>
        expect(error()?.textContent).toBe("run.exe is not a file type that can be attached."),
      );
      expect(error()!.getAttribute("role")).toBe("status");
      expect(
        onReject.mock.lastCall![0].map(({ file, reason }: AttachmentRejection<File>) => [
          file.name,
          reason,
        ]),
      ).toEqual([["run.exe", "type"]]);
      update({ attachments: [ready("a.txt")] });
      root.dispatchEvent(
        new DragEvent("drop", {
          dataTransfer: transfer([
            new File(["x".repeat(2001)], "big.png", { type: "image/png" }),
            "b.txt",
          ]),
          bubbles: true,
          cancelable: true,
        }),
      );
      expect(names(onAttach.mock.lastCall![0])).toEqual(["b.txt"]);
      await vi.waitFor(() => expect(error()?.textContent).toBe("big.png is larger than 2 kB."));
      update({ attachments: [ready("a.txt"), ready("b.txt")] });
      field.dispatchEvent(clipboardEvent("paste", transfer(["c.txt", "d.txt"])));
      expect(names(onAttach.mock.lastCall![0])).toEqual(["c.txt"]);
      await vi.waitFor(() => expect(error()?.textContent).toBe("Only 3 files can be attached."));
      expect(field.textContent).toBe("");
      await typeInto(field, "x");
      expect(error()).toBeNull();
    });

    test("opens the file picker from the attach button", async () => {
      const { root } = live({ onAttach: () => {} });
      const picker = root.querySelector<HTMLInputElement>(".culmen-prompt-input__picker")!;
      const click = vi.spyOn(picker, "click").mockImplementation(() => {});
      await userEvent.click(root.querySelector(".culmen-prompt-input__attach")!);
      expect(click).toHaveBeenCalledOnce();
    });

    test("offers no attach button without onAttach and takes no files while disabled", async () => {
      expect(live().root.querySelector(".culmen-prompt-input__attach")).toBeNull();
      const onAttach = vi.fn();
      const { root, field } = live({ onAttach, disabled: true });
      root.dispatchEvent(
        new DragEvent("drop", {
          dataTransfer: transfer(["a.txt"]),
          bubbles: true,
          cancelable: true,
        }),
      );
      field.dispatchEvent(clipboardEvent("paste", transfer(["b.txt"])));
      expect(onAttach).not.toHaveBeenCalled();
    });

    test("returns focus to the field when the last file is removed", async () => {
      let attached = [ready("a.txt"), ready("b.txt")];
      const onRemoveAttachment = vi.fn((id: string) => {
        attached = attached.filter((file) => file.id !== id);
        handle.update({ attachments: attached });
      });
      const handle = live({ attachments: attached, onRemoveAttachment });
      const remove = (name: string) =>
        handle.root.querySelector<HTMLElement>(`[aria-label='Remove ${name}']`)!;
      await userEvent.click(remove("b.txt"));
      expect(onRemoveAttachment).toHaveBeenCalledWith(
        "b.txt",
        expect.objectContaining({ reason: "remove-press" }),
      );
      expect(document.activeElement).toBe(remove("a.txt"));
      await userEvent.click(remove("a.txt"));
      await frame();
      expect(handle.root.querySelector(".culmen-attachments")).toBeNull();
      expect(document.activeElement).toBe(handle.field);
    });
  });

  describe("PromptEditor pasting", () => {
    const long = "A line of a long log.\n".repeat(200);

    test("pastes plain text and never markup", async () => {
      const onValueChange = vi.fn();
      const { field } = live({ onValueChange });
      await userEvent.click(field);
      paste(field, {
        "text/plain": "Bold and linked",
        "text/html": '<b>Bold</b> and <a href="https://example.com">linked</a><img src="x">',
      });
      await frame();
      expect(onValueChange).toHaveBeenLastCalledWith(
        ["Bold and linked"],
        expect.objectContaining({ reason: "paste" }),
      );
      expect(field.querySelector("b, a, img")).toBeNull();
      expect(shown(field)).toBe("Bold and linked");
    });

    test("turns pasted token text, and a copy from another prompt editor, into tokens", async () => {
      const onValueChange = vi.fn();
      const source = live({ defaultValue: tokens.slice(0, 2) });
      const { field } = live({ onValueChange });
      await userEvent.click(field);
      paste(field, { "text/plain": "Ask [@Grace Hopper](mention:grace) " });
      await frame();
      expect(plain(onValueChange.mock.lastCall![0])).toEqual([
        "Ask ",
        { type: "mention", value: "grace", label: "Grace Hopper" },
        " ",
      ]);
      await userEvent.click(source.field);
      await userEvent.keyboard("{Control>}a{/Control}");
      const copied = new DataTransfer();
      source.field.dispatchEvent(clipboardEvent("copy", copied));
      await userEvent.click(field);
      await userEvent.keyboard("{Control>}{End}{/Control}");
      paste(field, copied);
      await frame();
      expect(plain(onValueChange.mock.lastCall![0])).toEqual([
        "Ask ",
        { type: "mention", value: "grace", label: "Grace Hopper" },
        " Ask ",
        { type: "mention", value: "ada", label: "Ada Lovelace" },
      ]);
      expect(onValueChange.mock.lastCall![1].reason).toBe("paste");
    });

    test("attaches text longer than maxPasteLength as a text file and says so", async () => {
      const onAttach = vi.fn();
      const onValueChange = vi.fn();
      const { field, status } = live({ maxPasteLength: 2000, onAttach, onValueChange });
      await userEvent.click(field);
      paste(field, { "text/plain": long });
      await frame();
      expect(onValueChange).not.toHaveBeenCalled();
      expect(shown(field)).toBe("");
      const [file] = onAttach.mock.lastCall![0] as File[];
      expect([file!.name, file!.type, file!.size]).toEqual([
        "Pasted text.txt",
        "text/plain",
        long.length,
      ]);
      expect(await file!.text()).toBe(long);
      const said = "The pasted text was attached as Pasted text.txt";
      await vi.waitFor(() => expect(status!.textContent).toBe(said));
      paste(field, { "text/plain": long });
      await frame();
      expect(onAttach).toHaveBeenCalledTimes(2);
      expect(status!.textContent).toBe("");
      await vi.waitFor(() =>
        expect(status!.textContent).toBe("The pasted text was attached as Pasted text 2.txt"),
      );
    });

    test("puts a pasted text file back in the field", async () => {
      const onRemoveAttachment = vi.fn();
      const handle = live({
        maxPasteLength: 20,
        onRemoveAttachment,
        onAttach: ([file]) =>
          handle.update({
            attachments: [
              { id: "own", name: "Notes.txt", size: file!.size, type: "text/plain" },
              { id: "paste", name: file!.name, size: file!.size, type: file!.type },
            ],
          }),
      });
      const { root, field } = handle;
      await typeInto(field, "See ");
      paste(field, { "text/plain": "a text that is longer than allowed" });
      await frame();
      expect(shown(field)).toBe("See ");
      const shows = root.querySelectorAll<HTMLElement>(".culmen-attachments__show-text");
      expect(shows).toHaveLength(1);
      expect(shows[0]!.getAttribute("aria-label")).toBe("Show Pasted text.txt in the text field");
      await expectNoViolations();
      await userEvent.hover(shows[0]!);
      await expect.poll(() => document.querySelector(".culmen-tooltip")).not.toBeNull();
      await pause(300);
      await userEvent.click(shows[0]!);
      expect(shown(field)).toBe("See a text that is longer than allowed");
      expect(onRemoveAttachment).toHaveBeenCalledExactlyOnceWith(
        "paste",
        expect.objectContaining({ reason: "remove-press", event: expect.any(MouseEvent) }),
      );
      expect(document.activeElement).toBe(field);
    });

    test("keeps formatting as Markdown only when people can format", async () => {
      const html = '<p>Ship <b>it</b>, see <a href="https://a.test/">docs</a></p>';
      const { field, update } = live({ formatting: true });
      await userEvent.click(field);
      await import("@culmen/core/engines/paste");
      await frame();
      paste(field, { "text/plain": "Ship it, see docs", "text/html": html });
      await vi.waitFor(() => expect(shown(field)).toBe("Ship **it**, see [docs](https://a.test/)"));
      await typeInto(field, "{Control>}z{/Control}");
      expect(shown(field)).toBe("");
      update({ formatting: false });
      paste(field, { "text/plain": "Ship it, see docs", "text/html": html });
      await frame();
      expect(shown(field)).toBe("Ship it, see docs");
    });

    test("checks a pasted text file against the limits like a dropped file", async () => {
      const onAttach = vi.fn();
      const onReject = vi.fn();
      const { root, field, status } = live({
        maxPasteLength: 2000,
        maxFileSize: 3000,
        onAttach,
        onReject,
      });
      await userEvent.click(field);
      paste(field, { "text/plain": long });
      await frame();
      expect(onAttach).not.toHaveBeenCalled();
      expect(onReject.mock.lastCall![0][0].reason).toBe("size");
      await vi.waitFor(() =>
        expect(root.querySelector(".culmen-prompt-input__error")?.textContent).toBe(
          "Pasted text.txt is larger than 3 kB.",
        ),
      );
      expect(shown(field)).toBe("");
      await pause(500);
      expect(status!.textContent).toBe("");
    });

    test("keeps short pastes, and every paste without onAttach, as text", async () => {
      const onAttach = vi.fn();
      const { field } = live({ maxPasteLength: 2000, onAttach });
      await userEvent.click(field);
      paste(field, { "text/plain": "short" });
      await frame();
      expect(shown(field)).toBe("short");
      expect(onAttach).not.toHaveBeenCalled();
      const other = live({ maxPasteLength: 2000 });
      await userEvent.click(other.field);
      paste(other.field, { "text/plain": long });
      await frame();
      expect(other.field.textContent).toBe(long);
    });
  });

  describe("PromptEditor controls", () => {
    test("reports the chosen model and places extra controls around it", async () => {
      const onModelChange = vi.fn();
      const { root } = live({ models, model: "fast", onModelChange, start: "Tools", end: "Voice" });
      const model = root.querySelector<HTMLElement>(".culmen-prompt-editor__model")!;
      expect(model.getAttribute("aria-label")).toBe("Model: Fast");
      const actions = root.querySelector(".culmen-prompt-input__actions")!;
      expect(actions.textContent).toBe("ToolsFastVoice");
      await userEvent.click(model);
      await optionsShow(2);
      await userEvent.click(options()[1]!);
      expect(onModelChange).toHaveBeenCalledWith("deep", expect.anything());
      expect(actions.lastElementChild!.lastElementChild!.getAttribute("aria-label")).toBe("Send");
    });

    test("starts on the first model and keeps the pick when the app names none", async () => {
      const onSubmit = vi.fn();
      const { root, field } = live({ models, onSubmit });
      const model = root.querySelector<HTMLElement>(".culmen-prompt-editor__model")!;
      expect(model.getAttribute("aria-label")).toBe("Model: Fast");
      await userEvent.click(model);
      await optionsShow(2);
      await userEvent.click(options()[1]!);
      expect(model.getAttribute("aria-label")).toBe("Model: Deep");
      await typeInto(field, "Go{Enter}");
      expect(onSubmit).toHaveBeenLastCalledWith(["Go"], "Go", { ...noChoices, model: "deep" });
    });

    test("disables the field and every control", () => {
      const onSubmit = vi.fn();
      const { root, field, submit } = live({
        disabled: true,
        models,
        onAttach: () => {},
        defaultValue: ["Hi"],
        onSubmit,
      });
      expect(field.getAttribute("contenteditable")).not.toBe("true");
      expect(field.getAttribute("aria-disabled")).toBe("true");
      for (const control of root.querySelectorAll("button")) expect(control.disabled).toBe(true);
      root.requestSubmit();
      expect(onSubmit).not.toHaveBeenCalled();
      expect(submit.disabled).toBe(true);
    });

    test("passes the files, tools, model and effort with a queued message", async () => {
      const onQueue = vi.fn();
      const attachments = [ready("upload.log")];
      const { field, update } = live({
        streaming: true,
        onQueue,
        attachments,
        models,
        efforts,
        tools: [
          { id: "web", label: "Web search" },
          { id: "tests", label: "Run tests" },
        ],
        defaultActiveTools: ["tests", "gone"],
      });
      await typeInto(field, "Next{Enter}");
      const choices = { attachments, tools: ["tests"], model: "fast", effort: "low" };
      expect(onQueue).toHaveBeenLastCalledWith(["Next"], "Next", choices);
      update({ model: "deep" });
      await typeInto(field, "Again{Enter}");
      expect(onQueue).toHaveBeenLastCalledWith(["Again"], "Again", { ...choices, model: "deep" });
    });

    test("shows and passes only a model that is still offered", async () => {
      const onSubmit = vi.fn();
      const { root, field, update } = live({ onSubmit, models, model: "deep" });
      const shownModel = () => root.querySelector(".culmen-model-picker__value")!.textContent;
      update({ models: models.filter(({ value }) => value !== "deep") });
      expect(shownModel()).toBe(models.find(({ value }) => value === "fast")!.label);
      await typeInto(field, "Go{Enter}");
      expect(onSubmit).toHaveBeenLastCalledWith(["Go"], "Go", { ...noChoices, model: "fast" });
      update({ models: [] });
      await typeInto(field, "On{Enter}");
      expect(onSubmit).toHaveBeenLastCalledWith(["On"], "On", noChoices);
    });

    test("has no effort button until the app gives efforts, and then one after the model", () => {
      const { root, update } = live({ models });
      const pickers = () =>
        [...root.querySelectorAll(".culmen-model-picker")].map((each) =>
          each.getAttribute("aria-label"),
        );
      expect(pickers()).toEqual(["Model: Fast"]);
      update({ efforts });
      expect(pickers()).toEqual(["Model: Fast", "Effort: Low"]);
      update({ effortLabel: "Thinking", effort: "high" });
      expect(pickers()).toEqual(["Model: Fast", "Thinking: High"]);
      update({ efforts: [] });
      expect(pickers()).toEqual(["Model: Fast"]);
    });

    test("keeps the picked effort and sends it, and a refused one changes nothing", async () => {
      const onSubmit = vi.fn();
      const onEffortChange = vi.fn();
      const { root, field, update } = live({ efforts, onSubmit, onEffortChange });
      const effort = root.querySelector<HTMLElement>(".culmen-prompt-editor__effort")!;
      const pick = async (index: number) => {
        await userEvent.click(effort);
        await optionsShow(2);
        await userEvent.click(options()[index]!);
        await optionsShow(0);
      };
      await pick(1);
      expect(onEffortChange).toHaveBeenLastCalledWith("high", expect.anything());
      expect(effort.getAttribute("aria-label")).toBe("Effort: High");
      await typeInto(field, "Go{Enter}");
      expect(onSubmit).toHaveBeenLastCalledWith(["Go"], "Go", { ...noChoices, effort: "high" });
      update({
        onEffortChange: (_: string, details: ChangeDetails) => details.cancel(),
      });
      await pick(0);
      expect(effort.getAttribute("aria-label")).toBe("Effort: High");
    });

    test("follows the effort of the app, and shows and sends only one still offered", async () => {
      const onSubmit = vi.fn();
      const { root, field, update } = live({ efforts, effort: "high", onSubmit });
      const effort = root.querySelector<HTMLElement>(".culmen-prompt-editor__effort")!;
      await userEvent.click(effort);
      await optionsShow(2);
      await userEvent.click(options()[0]!);
      expect(effort.getAttribute("aria-label")).toBe("Effort: High");
      update({ efforts: efforts.slice(0, 1) });
      expect(effort.getAttribute("aria-label")).toBe("Effort: Low");
      await typeInto(field, "Go{Enter}");
      expect(onSubmit).toHaveBeenLastCalledWith(["Go"], "Go", { ...noChoices, effort: "low" });
    });

    test("queues the next message while a response streams and takes one back", async () => {
      const onQueue = vi.fn();
      const onStop = vi.fn();
      const onRemoveQueued = vi.fn();
      const { root, field, update } = live({ streaming: true, onQueue, onStop, onRemoveQueued });
      const status = () => root.querySelector(".culmen-prompt-input__queue-status")!.textContent;
      const add = () => root.querySelector<HTMLElement>("[aria-label='Send after this response']");
      expect(add()).toBeNull();
      await typeInto(field, "Next question{Enter}");
      expect(onQueue).toHaveBeenLastCalledWith(["Next question"], "Next question", noChoices);
      expect(shown(field)).toBe("");
      expect(status()).toBe("");
      update({
        queue: [
          { id: "one", text: "Next question" },
          { id: "two", text: "A long message that waits ".repeat(9) },
        ],
      });
      expect(status()).toBe("2 messages wait");
      expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
      await typeInto(field, "And one more");
      await userEvent.click(add()!);
      expect(onQueue).toHaveBeenLastCalledWith(["And one more"], "And one more", noChoices);
      expect(document.activeElement).toBe(field);
      await userEvent.click(
        root.querySelector("[aria-label='Remove from the queue: Next question']")!,
      );
      expect(onRemoveQueued).toHaveBeenCalledExactlyOnceWith(
        "one",
        expect.objectContaining({ reason: "remove-press" }),
      );
      expect(document.activeElement).toBe(field);
      await typeInto(field, "Not yet");
      const sent = onQueue.mock.calls.length;
      root
        .querySelector<HTMLElement>("[aria-label='Remove from the queue: Next question']")!
        .focus();
      await userEvent.keyboard("{Enter>5/}");
      expect(onQueue).toHaveBeenCalledTimes(sent);
      expect(onStop).not.toHaveBeenCalled();
      await expectNoViolations();
    });

    test("puts Markdown marks around the selection from the bar and the keyboard", async () => {
      const { root, field } = live({
        formatting: true,
        defaultValue: ["Ask ", { type: "mention", value: "ada", label: "Ada" }, " to look"],
      });
      const mod = server.platform === "darwin" ? "Meta" : "Control";
      const appShortcut = vi.fn((event: KeyboardEvent) => event.defaultPrevented);
      addEventListener("keydown", appShortcut);
      disposers.push(() => removeEventListener("keydown", appShortcut));
      await userEvent.click(field);
      await userEvent.keyboard("{End}{Shift>}{ArrowLeft>4/}{/Shift}");
      expect(String(getSelection())).toBe("look");
      await userEvent.keyboard(`{${mod}>}b{/${mod}}`);
      await vi.waitFor(() => expect(shown(field)).toBe("Ask Ada mention to **look**"));
      expect(String(getSelection())).toBe("look");
      expect(appShortcut).toHaveLastReturnedWith(true);
      await userEvent.keyboard(`{${mod}>}z{/${mod}}`);
      await vi.waitFor(() => expect(shown(field)).toBe("Ask Ada mention to look"));
      const toggle = root.querySelector<HTMLElement>("[aria-label=Formatting]")!;
      expect(toggle.getAttribute("aria-expanded")).toBe("false");
      await userEvent.click(toggle);
      const bar = await vi.waitFor(() => {
        const found = root.querySelector<HTMLElement>("[role=toolbar]");
        if (!found) throw new Error("no bar");
        return found;
      });
      expect(toggle.getAttribute("aria-controls")).toBe(bar.id);
      await typeInto(field, "{End}{Shift>}{ArrowLeft>4/}{/Shift}");
      await userEvent.click(bar.querySelector("[aria-label=Italic]")!);
      await vi.waitFor(() => expect(shown(field)).toBe("Ask Ada mention to _look_"));
      expect(document.activeElement).toBe(field);
      expect(String(getSelection())).toBe("look");
      await frame();
      bar.querySelector<HTMLElement>("[aria-label=Bold]")!.focus();
      await userEvent.keyboard("{Enter}");
      await vi.waitFor(() => expect(shown(field)).toBe("Ask Ada mention to _**look**_"));
      await userEvent.click(bar.querySelector("[aria-label=Quote]")!);
      await vi.waitFor(() => expect(shown(field)).toBe("> Ask Ada mention to _**look**_"));
      expect(field.querySelectorAll("[data-token-type]")).toHaveLength(1);
      await expectNoViolations();
    });

    test("offers other ways to send and keeps the draft", async () => {
      const onSelect = vi.fn();
      const onSubmit = vi.fn();
      const { root, field, update } = live({
        defaultValue: ["Standup at ten"],
        sendOptions: [{ id: "tomorrow", label: "Send tomorrow at 9:00", onSelect }],
        onSubmit,
      });
      const more = () => root.querySelector<HTMLElement>("[aria-label='More ways to send']");
      await userEvent.click(more()!);
      const item = await firstMenuItem();
      await userEvent.click(item);
      expect(onSelect).toHaveBeenCalledExactlyOnceWith(["Standup at ten"], "Standup at ten");
      expect(onSubmit).not.toHaveBeenCalled();
      expect(shown(field)).toBe("Standup at ten");
      update({ streaming: true });
      expect(more()).toBeNull();
    });

    test("offers other ways to send only when Send would send", async () => {
      const onSelect = vi.fn();
      const { root, update } = live({
        sendOptions: [{ id: "tomorrow", label: "Send tomorrow at 9:00", onSelect }],
      });
      await userEvent.click(root.querySelector("[aria-label='More ways to send']")!);
      const option = await firstMenuItem();
      const isDisabled = () => option.getAttribute("aria-disabled") === "true";
      expect(isDisabled()).toBe(true);
      option.click();
      update({ attachments: [{ ...ready("a.txt"), status: "uploading" }] });
      expect(isDisabled()).toBe(true);
      option.click();
      expect(onSelect).not.toHaveBeenCalled();
      update({ attachments: [ready("a.txt")] });
      expect(isDisabled()).toBe(false);
      option.click();
      expect(onSelect).toHaveBeenCalledExactlyOnceWith([], "");
    });

    test("fits 320 CSS pixels with every control and long tokens", () => {
      const { root } = live(
        {
          models: [{ value: "fast", label: "A model with a rather long name" }],
          efforts: [{ value: "high", label: "Extra high for the hardest work" }],
          onAttach: () => {},
          start: "Tools",
          end: "Voice",
          defaultValue: [
            {
              type: "mention",
              value: "long",
              label: "a-very-long-file-name-for-a-narrow-screen.ts",
            },
          ],
          attachments: [ready("a-very-long-attachment-name-for-a-narrow-screen.txt")],
        },
        "320px",
      );
      expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
      const edge = root.getBoundingClientRect().right + 0.5;
      for (const element of root.querySelectorAll(
        "[data-token-type], button, .culmen-attachments__item, .culmen-prompt-editor__field",
      ))
        expect(element.getBoundingClientRect().right).toBeLessThanOrEqual(edge);
    });
  });

  describe.runIf(canRecord)("PromptEditor voice", () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    test("puts what a person says at the caret", async () => {
      const onValueChange = vi.fn();
      const { root, field } = live({
        defaultValue: ["Fix the."],
        transcribe: async () => " upload retry ",
        onValueChange,
      });
      await userEvent.click(field);
      await userEvent.keyboard("{End}{ArrowLeft}");
      const voice = root.querySelector<HTMLElement>(".culmen-voice-input")!;
      await startListening(voice);
      await expectNoViolations();
      await userEvent.click(voice.querySelector("button")!);
      await vi.waitFor(() => expect(shown(field)).toBe("Fix the upload retry."));
      expect(onValueChange.mock.lastCall![1].reason).toBe("dictation");
      expect(document.activeElement).toBe(field);
    });

    test("shows words while a person speaks, corrects them and undoes them in one step", async () => {
      const onValueChange = vi.fn();
      const { field, voice, say, begin } = speak({
        defaultValue: ["Fix the."],
        onValueChange,
      });
      await userEvent.click(field);
      await userEvent.keyboard("{End}{ArrowLeft}");
      await begin();
      await say("um", "Fix the um.");
      await say("", "Fix the.");
      await say("up load", "Fix the up load.");
      await say("upload retry", "Fix the upload retry.");
      expect(onValueChange.mock.calls.map(([value, { reason }]) => [value[0], reason])).toEqual([
        ["Fix the um.", "dictation"],
        ["Fix the.", "dictation"],
        ["Fix the up load.", "dictation"],
        ["Fix the upload retry.", "dictation"],
      ]);
      expect(voice.contains(document.activeElement)).toBe(true);
      await expectNoViolations();
      await say(undefined, "Fix the upload retry.");
      await vi.waitFor(() => expect(voice.dataset.status).toBe("idle"));
      expect(document.activeElement).toBe(field);
      await userEvent.keyboard("s");
      expect(shown(field)).toBe("Fix the upload retrys.");
      await userEvent.keyboard("{ControlOrMeta>}z{/ControlOrMeta}");
      expect(shown(field)).toBe("Fix the upload retry.");
      await userEvent.keyboard("{ControlOrMeta>}z{/ControlOrMeta}");
      expect(shown(field)).toBe("Fix the.");
    });

    test("drops the words with the sound and brings back the text they replaced", async () => {
      const { root, field, voice, say, begin, signal } = speak({
        defaultValue: ["Ask ", { type: "mention", value: "ada", label: "Ada" }],
      });
      await userEvent.click(field);
      await userEvent.keyboard("{ControlOrMeta>}a{/ControlOrMeta}");
      await begin();
      await say("Test", "Test");
      await say("Test the retry", "Test the retry");
      await userEvent.click(root.querySelector(".culmen-voice-input__discard")!);
      await vi.waitFor(() => expect(shown(field)).toBe("Ask Ada mention"));
      expect(signal().aborted).toBe(true);
      expect(voice.dataset.status).toBe("idle");
    });

    test("puts the next words where the person was after a discard", async () => {
      const { root, field, say, begin } = speak({ defaultValue: ["Fix the."] });
      await userEvent.click(field);
      await userEvent.keyboard("{End}{ArrowLeft}");
      await begin();
      await say("um well", "Fix the um well.");
      await userEvent.click(root.querySelector(".culmen-voice-input__discard")!);
      await vi.waitFor(() => expect(shown(field)).toBe("Fix the."));
      await begin();
      await say("retry", "Fix the retry.");
    });

    test("leaves the caret alone when the words are corrected to nothing", async () => {
      const { field, say, begin } = speak({ defaultValue: ["Fix the."] });
      await userEvent.click(field);
      await userEvent.keyboard("{End}{ArrowLeft}");
      await begin();
      await say("um", "Fix the um.");
      await userEvent.click(field);
      await userEvent.keyboard("{Home}No");
      await say("", "NoFix the.");
      await userEvent.keyboard("w ");
      expect(shown(field)).toBe("Now Fix the.");
    });

    test("brings back the text it replaced when a person typed meanwhile", async () => {
      const { root, field, say, begin } = speak({ defaultValue: ["Fix the loop"] });
      await userEvent.click(field);
      await userEvent.keyboard("{End}{Shift>}{ArrowLeft>4/}{/Shift}");
      await begin();
      await say("retry", "Fix the retry");
      await userEvent.click(field);
      await userEvent.keyboard("{Home}Now ");
      await userEvent.click(root.querySelector(".culmen-voice-input__discard")!);
      await vi.waitFor(() => expect(shown(field)).toBe("Now Fix the loop"));
    });

    test("takes out only the spoken words when a person typed meanwhile", async () => {
      const { root, field, say, begin } = speak({ defaultValue: ["Fix"] });
      await userEvent.click(field);
      await userEvent.keyboard("{End}");
      await begin();
      await say("the retry", "Fix the retry");
      await userEvent.click(field);
      await userEvent.keyboard("{Home}Now ");
      await say("the retry and", "Now Fix the retry and");
      await userEvent.click(root.querySelector(".culmen-voice-input__discard")!);
      await vi.waitFor(() => expect(shown(field)).toBe("Now Fix"));
    });

    test.each([
      ["then more", ["retry", "retry loop"], "Please Fix the retry loop"],
      ["after another word", ["re", "retry"], "Please Fix the retry"],
    ])("keeps earlier typing when a person says the selected word, %s", async (_, said, end) => {
      const onValueChange = vi.fn();
      const { field, say, begin } = speak({ defaultValue: ["Fix the retry"], onValueChange });
      await userEvent.click(field);
      await userEvent.keyboard("{Home}Please {End}{Shift>}{ArrowLeft>5/}{/Shift}");
      await begin();
      for (const text of said) await say(text, `Please Fix the ${text}`);
      expect(shown(field)).toBe(end);
      expect(onValueChange.mock.lastCall![0]).toEqual([end]);
    });

    test("keeps words the app refuses to take out", async () => {
      const { say, begin } = speak({
        onValueChange: (value, details) => {
          if (value.join("") === "") details.cancel();
        },
      });
      await begin();
      await say("um", "um");
      await say("", "um");
      await say("the retry", "the retry");
    });

    test("keeps the last words the app accepted, however fast the next ones come", async () => {
      const { field, voice } = speak({
        async *dictate() {
          yield* ["Fix", "Fix it", "Fix no", "Fix not", "Fix now"];
        },
        onValueChange: (value, details) => {
          if (value.join("").includes("no")) details.cancel();
        },
      });
      await pressToSpeak(voice);
      await vi.waitFor(() => expect(voice.dataset.status).toBe("idle"));
      expect(shown(field)).toBe("Fix it");
    });

    test("leaves the caret alone when the app refuses the words", async () => {
      const { field, say, begin } = speak({
        defaultValue: ["Fix"],
        onValueChange: (value, details) => {
          if (value.join("").length > 10) details.cancel();
        },
      });
      await userEvent.click(field);
      await userEvent.keyboard("{End}");
      await begin();
      await say("the", "Fix the");
      await userEvent.click(field);
      await userEvent.keyboard("{Home}");
      await say("the retry", "Fix the");
      await userEvent.keyboard("No ");
      expect(shown(field)).toBe("No Fix the");
    });

    test("stops when the app clears the prompt", async () => {
      const { voice, say, begin, update } = speak({ value: ["Fix"], onValueChange: () => {} });
      await begin();
      update({ value: [] });
      await vi.waitFor(() => expect(voice.dataset.status).toBe("idle"));
      await say("late", "");
    });

    test("leaves the caret and the changes of a person who types meanwhile", async () => {
      const { field, say, begin } = speak({ defaultValue: ["Fix"] });
      await userEvent.click(field);
      await userEvent.keyboard("{End}");
      await begin();
      await say("the retry", "Fix the retry");
      await userEvent.click(field);
      await userEvent.keyboard("{Home}Now ");
      await say("the retry and", "Now Fix the retry and");
      await userEvent.keyboard("please ");
      expect(shown(field)).toBe("Now please Fix the retry and");
      await userEvent.keyboard("{Control>}{End}{/Control}{Backspace>3/}or");
      await say("the retry and then test", "Now please Fix the retry or then test");
    });

    test("sending ends the dictation, and nothing late gets into the next prompt", async () => {
      const onSubmit = vi.fn();
      const { field, voice, say, begin, signal } = speak({ onSubmit });
      await begin();
      await say("Fix the retry", "Fix the retry");
      await userEvent.click(field);
      await userEvent.keyboard("{Enter}");
      expect(onSubmit.mock.lastCall![1]).toBe("Fix the retry");
      expect(signal().aborted).toBe(true);
      await vi.waitFor(() => expect(voice.dataset.status).toBe("idle"));
      await say("Fix the retry now", "");
    });

    test("keeps the words that arrived before the app failed", async () => {
      const { field, voice } = speak({
        async *dictate() {
          yield "Fix the";
          throw new Error("offline");
        },
      });
      await pressToSpeak(voice);
      await vi.waitFor(() => expect(voice.dataset.status).toBe("failed"));
      expect(shown(field)).toBe("Fix the");
    });
  });

  describe("PromptEditor improve", () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    test.runIf(canRecord)(
      "puts speech after what was last written while the focus is elsewhere",
      async () => {
        const said = ["first", "second"];
        const { root, field } = live({
          defaultValue: ["draft"],
          improve: async () => "A longer and better draft",
          transcribe: async () => said.shift()!,
        });
        await userEvent.click(field);
        await userEvent.click(improveButton(root));
        await vi.waitFor(() => expect(shown(field)).toBe("A longer and better draft"));
        const voice = root.querySelector<HTMLElement>(".culmen-voice-input")!;
        const speakAndRead = async (text: string) => {
          await startListening(voice);
          await userEvent.click(voice.querySelector("button")!);
          (document.activeElement as HTMLElement).blur();
          await vi.waitFor(() => expect(shown(field)).toBe(text));
          await vi.waitFor(() => expect(voice.dataset.status).toBe("idle"));
        };
        await speakAndRead("A longer and better draft first");
        await speakAndRead("A longer and better draft first second");
      },
    );

    test("says when there is nothing to improve", async () => {
      const onValueChange = vi.fn();
      const { root } = live({
        defaultValue: ["Draft"],
        improve: async () => "Draft",
        onValueChange,
      });
      await userEvent.click(improveButton(root));
      await vi.waitFor(() =>
        expect(improvement(root)!.textContent).toBe("There is nothing to improve"),
      );
      expect(onValueChange).not.toHaveBeenCalled();
    });

    test("shows the better prompt as it is written, then replaces the prompt", async () => {
      const { promise, resolve: finish } = Promise.withResolvers<void>();
      const onValueChange = vi.fn();
      const ada = { type: "mention", value: "ada", label: "Ada" };
      const improve = vi.fn(async function* () {
        yield "Ask [@Ada]";
        await promise;
        yield "(mention:ada) to review the retry";
      });
      const { root, field, status } = live({ defaultValue: ["ask ", ada], improve, onValueChange });
      await userEvent.click(improveButton(root));
      await vi.waitFor(() => expect(improvement(root)!.textContent).toBe("Ask [@Ada]"));
      expect(improveButton(root).getAttribute("aria-label")).toBe("Stop improving");
      expect(onValueChange).not.toHaveBeenCalled();
      await vi.waitFor(() => expect(status!.textContent).toBe("Improving the prompt"));
      await expectNoViolations();
      finish();
      await vi.waitFor(() => expect(improvement(root)!.dataset.status).toBe("done"));
      expect(onValueChange).toHaveBeenCalledOnce();
      expect(onValueChange.mock.lastCall![0]).toMatchObject(["Ask ", ada, " to review the retry"]);
      expect(onValueChange.mock.lastCall![1].reason).toBe("improve");
      await expectNoViolations();
      await userEvent.click(root.querySelector(".culmen-prompt-editor__undo-improve")!);
      expect(onValueChange.mock.lastCall![0]).toMatchObject(["ask ", ada]);
      expect(improvement(root)).toBeNull();
      expect(document.activeElement).toBe(field);
    });

    test("stops when the prompt changes, is sent or the button is pressed", async () => {
      const signals: AbortSignal[] = [];
      const improve = (_: InlineCompletionRequest, signal: AbortSignal) => {
        signals.push(signal);
        return new Promise<string>((resolve) => {
          signal.addEventListener("abort", () => resolve("Too late"));
        });
      };
      const { root, field } = live({ defaultValue: ["Draft"], improve });
      await userEvent.click(improveButton(root));
      await userEvent.click(improveButton(root));
      expect(signals[0]!.aborted).toBe(true);
      await userEvent.click(improveButton(root));
      await typeInto(field, "s");
      expect(signals[1]!.aborted).toBe(true);
      await userEvent.click(improveButton(root));
      await typeInto(field, "{Enter}");
      expect(signals[2]!.aborted).toBe(true);
      await frame();
      expect(shown(field)).toBe("");
      expect(improvement(root)).toBeNull();
      expect(improveButton(root).getAttribute("aria-disabled")).toBe("true");
    });

    test("keeps the prompt when it fails, and says so", async () => {
      const { root, field, status } = live({
        defaultValue: ["Draft"],
        improve: () => Promise.reject(new Error("offline")),
      });
      await userEvent.click(improveButton(root));
      const said = "The prompt could not be improved. Try again.";
      await vi.waitFor(() => expect(status!.textContent).toBe(said));
      expect(improvement(root)!.textContent).toBe(said);
      expect(shown(field)).toBe("Draft");
    });
  });

  describe("PromptEditor tools", () => {
    const tools = [
      { id: "web", label: "Web search", description: "Read pages on the web" },
      { id: "image", label: "Create an image" },
      { id: "code", label: "Run code", disabled: true },
    ];

    test("turns tools on in the menu and off from their button", async () => {
      const onActiveToolsChange = vi.fn();
      const { root, field } = live({ tools, onAttach: () => {}, onActiveToolsChange });
      expect(root.querySelector(".culmen-prompt-input__attach")).toBeNull();
      const add = root.querySelector<HTMLElement>("[aria-label='Add files and tools']")!;
      const picker = root.querySelector<HTMLInputElement>(".culmen-prompt-input__picker")!;
      const pick = vi.spyOn(picker, "click").mockImplementation(() => {});
      await userEvent.click(add);
      await userEvent.click(await menuItem("Attach files"));
      expect(pick).toHaveBeenCalledOnce();
      await userEvent.click(add);
      const web = await menuItem("Web search");
      expect(web.getAttribute("aria-checked")).toBe("false");
      expect((await menuItem("Run code")).getAttribute("aria-disabled")).toBe("true");
      await expectNoViolations();
      await userEvent.click(web);
      expect(onActiveToolsChange).toHaveBeenLastCalledWith(["web"], expect.anything());
      const on = root.querySelector<HTMLElement>("[aria-label='Turn off Web search']")!;
      expect(on.textContent).toContain("Web search");
      await expectNoViolations();
      await userEvent.click(on);
      expect(onActiveToolsChange).toHaveBeenLastCalledWith([], expect.anything());
      expect(root.querySelector("[aria-label='Turn off Web search']")).toBeNull();
      expect(document.activeElement).toBe(field);
    });

    test("cuts a long name short, and keeps ids it does not know", async () => {
      const onActiveToolsChange = vi.fn();
      const { root } = live({
        tools: [{ id: "long", label: "a".repeat(120) }],
        defaultActiveTools: ["later", "long"],
        onActiveToolsChange,
      });
      root.style.inlineSize = "18rem";
      expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
      await userEvent.click(root.querySelector("[aria-label^='Turn off']")!);
      expect(onActiveToolsChange).toHaveBeenLastCalledWith(["later"], expect.anything());
    });

    test("keeps the tools the app gives", async () => {
      const { root } = live({ tools, activeTools: ["image"] });
      await userEvent.click(root.querySelector("[aria-label='Turn off Create an image']")!);
      expect(root.querySelector("[aria-label='Turn off Create an image']")).not.toBeNull();
    });
  });

  describe("PromptEditor queue", () => {
    const queue: QueuedPrompt[] = [
      { id: "one", text: "First" },
      {
        id: "two",
        text: "Ask Ada",
        value: ["Ask ", { type: "mention", value: "ada", label: "Ada Lovelace" }],
      },
      { id: "three", text: "Third" },
    ];

    test("edits a queued message with its tokens, and undo brings the draft back", async () => {
      const onEditQueued = vi.fn();
      const { root, field } = live({
        streaming: true,
        onQueue: () => {},
        onEditQueued,
        queue,
        defaultValue: ["Draft"],
      });
      await userEvent.click(menuOf(root, "Ask Ada"));
      await userEvent.click(await menuItem("Edit"));
      expect(onEditQueued).toHaveBeenCalledExactlyOnceWith("two");
      expect(shown(field)).toBe("Ask Ada Lovelace mention");
      await vi.waitFor(() => expect(document.activeElement).toBe(field));
      await typeInto(field, "{Control>}z{/Control}");
      expect(shown(field)).toBe("Draft");
    });

    test("leaves a message in the queue when the app refuses the edit or it is disabled", async () => {
      const onEditQueued = vi.fn();
      const { root, field, update } = live({
        streaming: true,
        onSteer: () => {},
        onEditQueued,
        queue,
        onValueChange: (_, details) => details.cancel(),
      });
      await userEvent.click(menuOf(root, "First"));
      await userEvent.click(await menuItem("Edit"));
      expect(shown(field)).toBe("");
      expect(onEditQueued).not.toHaveBeenCalled();
      update({ disabled: true });
      expect((menuOf(root, "First") as HTMLButtonElement).disabled).toBe(true);
    });

    test("has no menu for one message that can only move", () => {
      const { root } = live({
        streaming: true,
        onQueue: () => {},
        onQueueOrderChange: () => {},
        queue: queue.slice(0, 1),
      });
      expect(menuOf(root, "First")).toBeNull();
    });

    test("steers with the command key while an emoji name is looked up", async () => {
      const onSteer = vi.fn();
      const onQueue = vi.fn();
      const mod = server.platform === "darwin" ? "Meta" : "Control";
      const { field } = live({ streaming: true, onQueue, onSteer, emoji: true });
      await typeInto(field, `ok :zzq{${mod}>}{Enter}{/${mod}}`);
      expect(onSteer).toHaveBeenCalledOnce();
      expect(onQueue).not.toHaveBeenCalled();
    });

    test("takes back the last one with ArrowUp in an empty prompt only", async () => {
      const onEditQueued = vi.fn();
      const { field } = live({ streaming: true, onQueue: () => {}, onEditQueued, queue });
      await typeInto(field, "{ArrowUp}");
      expect(onEditQueued).toHaveBeenCalledExactlyOnceWith("three");
      expect(shown(field)).toBe("Third");
      await typeInto(field, "{ArrowUp}");
      expect(onEditQueued).toHaveBeenCalledOnce();
    });

    test("moves a message, says where it is and keeps focus on it", async () => {
      const onQueueOrderChange = vi.fn((order: string[]) =>
        handle.update({ queue: order.map((id) => queue.find((each) => each.id === id)!) }),
      );
      const handle = live({ streaming: true, onQueue: () => {}, onQueueOrderChange, queue });
      const { root } = handle;
      await userEvent.click(menuOf(root, "First"));
      expect((await menuItem("Move up")).getAttribute("aria-disabled")).toBe("true");
      await userEvent.click(await menuItem("Move down"));
      expect(onQueueOrderChange).toHaveBeenLastCalledWith(
        ["two", "one", "three"],
        expect.anything(),
      );
      await vi.waitFor(() => expect(document.activeElement).toBe(menuOf(root, "First")));
      expect(root.querySelector(".culmen-prompt-input__queue-status")!.textContent).toBe(
        "3 messages wait Moved to 2 of 3.",
      );
    });

    test("sends a queued message now", async () => {
      const onSendQueued = vi.fn();
      const { root, field } = live({ streaming: true, onQueue: () => {}, onSendQueued, queue });
      await userEvent.click(root.querySelector("[aria-label='Send now: Third']")!);
      expect(onSendQueued).toHaveBeenCalledExactlyOnceWith("three");
      expect(document.activeElement).toBe(field);
    });

    test("queues with Enter and steers with the command key, or the reverse", async () => {
      const onQueue = vi.fn();
      const onSteer = vi.fn();
      const mod = server.platform === "darwin" ? "Meta" : "Control";
      const { root, field, update } = live({ streaming: true, onQueue, onSteer });
      await typeInto(field, "a{Enter}");
      expect(onQueue).toHaveBeenLastCalledWith(["a"], "a", noChoices);
      await typeInto(field, `b{${mod}>}{Enter}{/${mod}}`);
      expect(onSteer).toHaveBeenLastCalledWith(["b"], "b", noChoices);
      update({ whileStreaming: "steer" });
      await typeInto(field, "c{Enter}");
      expect(onSteer).toHaveBeenLastCalledWith(["c"], "c", noChoices);
      await typeInto(field, `d{${mod}>}{Enter}{/${mod}}`);
      expect(onQueue).toHaveBeenLastCalledWith(["d"], "d", noChoices);
      await typeInto(field, "e");
      await userEvent.click(root.querySelector("[aria-label='Choose when to send']")!);
      await userEvent.click(await menuItem("Send after this response"));
      expect(onQueue).toHaveBeenLastCalledWith(["e"], "e", noChoices);
      expect(onQueue).toHaveBeenCalledTimes(3);
      expect(onSteer).toHaveBeenCalledTimes(2);
    });
  });

  describe("PromptEditor submit shortcut", () => {
    test("sends with the command key too, in the only way there is", async () => {
      const onSubmit = vi.fn();
      const onQueue = vi.fn();
      const onSteer = vi.fn();
      const { field, update } = live({ onSubmit });
      expect(field.getAttribute("enterkeyhint")).toBe("send");
      await typeInto(field, `a${commandEnter}`);
      expect(onSubmit).toHaveBeenLastCalledWith(["a"], "a", noChoices);
      update({ streaming: true });
      await typeInto(field, `b${commandEnter}`);
      expect(shown(field)).toBe("b");
      update({ onQueue });
      await typeInto(field, commandEnter);
      expect(onQueue).toHaveBeenLastCalledWith(["b"], "b", noChoices);
      const steering = live({ streaming: true, onSteer });
      await typeInto(steering.field, `c${commandEnter}`);
      expect(onSteer).toHaveBeenLastCalledWith(["c"], "c", noChoices);
      expect(onSubmit).toHaveBeenCalledOnce();
    });

    test("leaves the command key to an input method, and to an app that handles it", async () => {
      const onSubmit = vi.fn();
      const { root, field } = live({ onSubmit });
      await typeInto(field, "a");
      field.dispatchEvent(enterPress({ keyCode: 229 }));
      expect(onSubmit).not.toHaveBeenCalled();
      field.addEventListener("keydown", (event) => event.preventDefault());
      field.dispatchEvent(enterPress({}));
      expect(onSubmit).not.toHaveBeenCalled();
      expect(root.contains(document.activeElement)).toBe(true);
    });

    test("with mod+enter, Enter adds a line and the command key sends", async () => {
      const onSubmit = vi.fn();
      const onQueue = vi.fn();
      const onSteer = vi.fn();
      const { field, submit, update } = live({ onSubmit, submitShortcut: "mod+enter" });
      expect(field.getAttribute("enterkeyhint")).toBe("enter");
      expect(submit.getAttribute("aria-keyshortcuts")).toMatch(/^(Control|Meta)\+Enter$/);
      await typeInto(field, "a{Enter}b{Shift>}{Enter}{/Shift}c");
      field.dispatchEvent(enterPress({ isComposing: true }));
      expect(onSubmit).not.toHaveBeenCalled();
      await userEvent.keyboard(commandEnter);
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith(["a\nb\nc"], "a\nb\nc", noChoices);
      expect(shown(field)).toBe("");
      update({ streaming: true, onQueue, onSteer });
      expect(submit.hasAttribute("aria-keyshortcuts")).toBe(false);
      await typeInto(field, `d{Enter}e${commandEnter}`);
      expect(onQueue).toHaveBeenCalledExactlyOnceWith(["d\ne"], "d\ne", noChoices);
      update({ whileStreaming: "steer" });
      await typeInto(field, `f${commandEnter}`);
      expect(onSteer).toHaveBeenCalledExactlyOnceWith(["f"], "f", noChoices);
    });

    test("with mod+enter, Enter still inserts a highlighted option", async () => {
      const onSubmit = vi.fn();
      const { field } = live({ onSubmit, mentions, submitShortcut: "mod+enter" });
      await typeInto(field, "@gr");
      await vi.waitFor(() => expect(document.querySelector("[role=option]")).not.toBeNull());
      await userEvent.keyboard(commandEnter);
      expect(onSubmit).not.toHaveBeenCalled();
      await userEvent.keyboard("{Enter}");
      expect(field.querySelector("[data-token-type]")).not.toBeNull();
      expect(shown(field)).not.toContain("\n");
    });

    test("with mod+enter, a name that matches no emoji takes a line or is sent", async () => {
      const onSubmit = vi.fn();
      const { field } = live({ onSubmit, emoji: true, submitShortcut: "mod+enter" });
      await typeInto(field, "ok :zzq{Enter}:zzq");
      expect(onSubmit).not.toHaveBeenCalled();
      await userEvent.keyboard(commandEnter);
      expect(onSubmit).toHaveBeenCalledOnce();
      expect(onSubmit.mock.calls[0]![1]).toBe("ok :zzq\n:zzq");
    });
  });

  describe("PromptEditor layout", () => {
    test("keeps one row until the draft wraps, and again once it is empty", async () => {
      const editor = live({ onAttach: () => {} });
      const { root, field } = editor;
      const attach = root.querySelector(".culmen-prompt-input__attach")!;
      expect(inOneRow(editor)).toBe(true);
      expect(attach.getBoundingClientRect().right).toBeLessThanOrEqual(
        field.getBoundingClientRect().left,
      );
      await typeInto(field, "Short");
      expect(inOneRow(editor)).toBe(true);
      await typeInto(field, " and now long enough to need a second line");
      await vi.waitFor(() => expect(inOneRow(editor)).toBe(false));
      await typeInto(field, "{Backspace>38/}");
      expect(root.hasAttribute("data-multiline")).toBe(true);
      await typeInto(field, "{Control>}a{/Control}{Backspace}");
      expect(inOneRow(editor)).toBe(true);
      await typeInto(field, "One{Shift>}{Enter}{/Shift}");
      await typeInto(field, "Two");
      await vi.waitFor(() => expect(inOneRow(editor)).toBe(false));
      expect(document.activeElement).toBe(field);
    });

    test("goes back to one row when the app clears the prompt", async () => {
      const editor = live({ value: ["One\nTwo"] });
      await vi.waitFor(() => expect(inOneRow(editor)).toBe(false));
      editor.update({ value: [] });
      await vi.waitFor(() => expect(inOneRow(editor)).toBe(true));
    });

    test("gives the field its own row when stacked or when the controls leave little room", async () => {
      expect(inOneRow(live({ layout: "stacked" }))).toBe(false);
      const wide = live({ models, model: "fast", onAttach: () => {} }, "30rem");
      expect(inOneRow(wide)).toBe(true);
      wide.root.parentElement!.style.inlineSize = "17rem";
      await vi.waitFor(() => expect(inOneRow(wide)).toBe(false));
      wide.root.parentElement!.style.inlineSize = "30rem";
      await vi.waitFor(() => expect(inOneRow(wide)).toBe(true));
    });

    test("shows Send as unavailable until there is something to send, and moves focus to the field", async () => {
      const onSubmit = vi.fn();
      const { field, submit, update } = live({ onSubmit });
      expect(submit.getAttribute("aria-disabled")).toBe("true");
      expect(submit.disabled).toBe(false);
      submit.focus();
      await userEvent.keyboard("{Enter}");
      expect(document.activeElement).toBe(field);
      expect(onSubmit).not.toHaveBeenCalled();
      await typeInto(field, "Hi");
      expect(submit.hasAttribute("aria-disabled")).toBe(false);
      update({ attachments: [{ ...ready("a.txt"), status: "uploading" }] });
      expect(submit.getAttribute("aria-disabled")).toBe("true");
      update({ streaming: true });
      expect(submit.hasAttribute("aria-disabled")).toBe(false);
    });

    test("shows where dragged files land, and nothing for other content", async () => {
      const { root, field } = live({ onAttach: () => {} });
      const drag = (type: string, data: DataTransfer, relatedTarget: Element | null = null) =>
        field.dispatchEvent(
          new DragEvent(type, {
            dataTransfer: data,
            relatedTarget,
            bubbles: true,
            cancelable: true,
          }),
        );
      const words = new DataTransfer();
      words.setData("text/plain", "words");
      const marked = async () => {
        await frame();
        return root.hasAttribute("data-dragging");
      };
      const files = transfer(["a.txt"]);
      drag("dragover", words);
      expect(await marked()).toBe(false);
      drag("dragover", files);
      expect(await marked()).toBe(true);
      expect(root.querySelector(".culmen-prompt-editor__drop")!.textContent).toBe("Drop to attach");
      drag("dragleave", files, root.querySelector(".culmen-prompt-input__attach"));
      expect(await marked()).toBe(true);
      drag("dragleave", files, document.body);
      expect(await marked()).toBe(false);
      drag("dragover", files);
      drag("drop", files);
      expect(await marked()).toBe(false);
    });
  });

  describe("PromptEditor emoji", () => {
    test("offers emoji by name after a colon and two letters and inserts the character", async () => {
      const onValueChange = vi.fn();
      const { field } = live({ emoji: true, onValueChange });
      await import("@culmen/core/emoji");
      await typeInto(field, "Ship it :r");
      expect(options()).toHaveLength(0);
      await userEvent.keyboard("ocket");
      await vi.waitFor(() => expect(optionLabels()[0]).toBe("rocket"));
      expect(listbox()!.getAttribute("aria-label")).toBe("Emoji");
      await expectNoViolations();
      await typeInto(field, "{Enter}");
      expect(onValueChange.mock.lastCall![0]).toEqual(["Ship it 🚀"]);
      await closed();
      await typeInto(field, " at 10:30 :)");
      await closed();
      expect(shown(field)).toBe("Ship it 🚀 at 10:30 :)");
    });

    test("sends on Enter right after a colon that names no emoji", async () => {
      const onSubmit = vi.fn();
      const { field } = live({ emoji: true, onSubmit });
      for (const text of ["haha :p", "list :", "ok :zq"]) {
        await typeInto(field, `${text}{Enter}`);
        expect(onSubmit).toHaveBeenLastCalledWith([text], text, noChoices);
        expect(shown(field)).toBe("");
      }
    });

    test("inserts a picked emoji at the caret as one undo step", async () => {
      const onValueChange = vi.fn();
      const { root, field } = live({ emoji: true, onValueChange });
      await import("@culmen/core/emoji");
      await typeInto(field, "Thanks all{ArrowLeft>4/}");
      await userEvent.click(root.querySelector(".culmen-prompt-editor__emoji")!);
      const search = await vi.waitFor(() => {
        const found = document.querySelector<HTMLElement>("[role=dialog] input");
        if (!found) throw new Error("no picker");
        return found;
      });
      await userEvent.type(search, "rocket{Enter}");
      await vi.waitFor(() =>
        expect(onValueChange).toHaveBeenLastCalledWith(
          ["Thanks🚀 all"],
          expect.objectContaining({ reason: "emoji" }),
        ),
      );
      await vi.waitFor(() => expect(document.activeElement).toBe(field));
      await typeInto(field, "!");
      expect(shown(field)).toBe("Thanks🚀! all");
    });
  });

  describe("PromptEditor inline completion", () => {
    const delay = 60;

    test("shows a completion once typing pauses and describes it to screen readers", async () => {
      const complete = completes(" world");
      const { field, status } = live({ complete, completionDelay: 500 });
      await typeInto(field, "Hello");
      expect(complete).not.toHaveBeenCalled();
      await ghostShows(" world");
      expect(complete).toHaveBeenCalledExactlyOnceWith(
        { text: "Hello", value: ["Hello"] },
        expect.any(AbortSignal),
      );
      expect(field.textContent).toBe("Hello");
      expect(ghost()!.closest("[aria-hidden=true]")).not.toBeNull();
      expect(field.contains(ghost())).toBe(false);
      const description = document.getElementById(field.getAttribute("aria-describedby")!)!;
      expect(description.textContent).toBe("Suggestion, Tab to accept, Escape to dismiss: world");
      await vi.waitFor(() => expect(status!.textContent).toBe(description.textContent));
    });

    test("turns off the browser's own suggestions only where it offers completions", () => {
      const { field } = live({});
      expect(field.getAttribute("writingsuggestions")).toBeNull();
      const { field: completing } = live({ complete: completes(" world") });
      expect(completing.getAttribute("writingsuggestions")).toBe("false");
    });

    test("accepts with Tab as one undo step and reports the change as a completion", async () => {
      const onValueChange = vi.fn();
      const { field, status } = live({
        complete: completes(" world"),
        completionDelay: delay,
        onValueChange,
      });
      await typeInto(field, "Hello");
      await ghostShows(" world");
      await typeInto(field, "{Tab}");
      expect(field.textContent).toBe("Hello world");
      expect(onValueChange).toHaveBeenLastCalledWith(
        ["Hello world"],
        expect.objectContaining({ reason: "completion" }),
      );
      expect(document.activeElement).toBe(field);
      expect(ghost()).toBeNull();
      expect(field.hasAttribute("aria-describedby")).toBe(false);
      await vi.waitFor(() => expect(status!.textContent).toBe("Inserted world"));
      await typeInto(field, "{Control>}z{/Control}");
      expect(field.textContent).toBe("Hello");
    });

    test("accepts one word with Control+ArrowRight and keeps the rest", async () => {
      const onValueChange = vi.fn();
      const { field } = live({
        complete: completes(" big, wide world"),
        completionDelay: delay,
        onValueChange,
      });
      await typeInto(field, "Hello");
      await ghostShows(" big, wide world");
      await typeInto(field, "{Control>}{ArrowRight}{/Control}");
      expect(field.textContent).toBe("Hello big");
      expect(onValueChange).toHaveBeenLastCalledWith(
        ["Hello big"],
        expect.objectContaining({ reason: "completion" }),
      );
      await ghostShows(", wide world");
      await typeInto(field, "{Control>}{ArrowRight}{/Control}{Tab}");
      expect(field.textContent).toBe("Hello big, wide world");
    });

    test("dismisses with Escape and asks again only after more typing", async () => {
      const complete = completes(" world");
      const { field } = live({ complete, completionDelay: delay });
      await typeInto(field, "Hello");
      await ghostShows(" world");
      complete.mockClear();
      await typeInto(field, "{Escape}");
      expect(ghost()).toBeNull();
      await pause(delay * 3);
      expect(complete).not.toHaveBeenCalled();
      await typeInto(field, "!");
      await asksFor(complete, "Hello!");
    });

    test("clears on typing, aborts the request in flight and never shows a stale result", async () => {
      const replies: ((text: string) => void)[] = [];
      const signals: AbortSignal[] = [];
      const complete = vi.fn(
        (_: { text: string }, signal: AbortSignal) =>
          new Promise<string | undefined>((resolve) => {
            signals.push(signal);
            replies.push(resolve);
          }),
      );
      const { field } = live({ complete, completionDelay: delay });
      await typeInto(field, "Hello");
      await asksFor(complete, "Hello");
      const stale = replies.length - 1;
      expect(signals[stale]!.aborted).toBe(false);
      await typeInto(field, " there");
      expect(signals[stale]!.aborted).toBe(true);
      replies[stale]!(" world");
      await pause(delay * 2);
      expect(ghost()).toBeNull();
      await asksFor(complete, "Hello there");
      replies.at(-1)!(", friend");
      await ghostShows(", friend");
      await typeInto(field, "?");
      expect(ghost()).toBeNull();
    });

    test("keeps the rest of the completion while the typing matches it", async () => {
      const complete = completes(" world");
      const { field } = live({ complete, completionDelay: delay });
      await typeInto(field, "Hello");
      await ghostShows(" world");
      complete.mockClear();
      await typeInto(field, " wo");
      expect(ghost()!.textContent).toBe("rld");
      expect(complete).not.toHaveBeenCalled();
    });

    test("leaves Tab to move focus when no completion shows", async () => {
      const complete = completes(undefined);
      const { field } = live({ complete, completionDelay: delay });
      await typeInto(field, "Hello");
      await asksFor(complete, "Hello");
      await userEvent.keyboard("{Tab}");
      expect(document.activeElement).not.toBe(field);
      expect(field.textContent).toBe("Hello");
    });

    test("asks nothing while an input method composes", async () => {
      const complete = completes(" world");
      const { field } = live({ complete, completionDelay: 500 });
      await typeInto(field, "Hello");
      field.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
      complete.mockClear();
      await pause(800);
      expect(complete).not.toHaveBeenCalled();
      expect(ghost()).toBeNull();
      field.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: "" }));
      await ghostShows(" world");
    });

    test("gives way to open options, which take Tab", async () => {
      const onValueChange = vi.fn();
      const { field } = live({
        mentions,
        complete: completes(" please"),
        completionDelay: delay,
        onValueChange,
      });
      await typeInto(field, "Ask");
      await ghostShows(" please");
      await typeInto(field, " @");
      expect(listbox()).not.toBeNull();
      expect(ghost()).toBeNull();
      await pause(delay * 3);
      expect(ghost()).toBeNull();
      await typeInto(field, "{Tab}");
      expect(plain(onValueChange.mock.lastCall![0])).toEqual([
        "Ask ",
        { type: "mention", value: "ada", label: "Ada Lovelace" },
        " ",
      ]);
    });

    test("clears on blur and on send, which sends only what was typed", async () => {
      const onSubmit = vi.fn();
      const { field, root } = live({
        complete: completes(" world"),
        completionDelay: delay,
        onSubmit,
      });
      await typeInto(field, "Hello");
      await ghostShows(" world");
      field.blur();
      await vi.waitFor(() => expect(ghost()).toBeNull());
      await userEvent.click(field);
      await typeInto(field, "{Control>}{End}{/Control}");
      await ghostShows(" world");
      await typeInto(field, "{Enter}");
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith(["Hello"], "Hello", noChoices);
      expect(ghost()).toBeNull();
      expect(root.querySelector(".culmen-prompt-editor__completion")).toBeNull();
    });

    test("starts at the caret after a token and wraps like the accepted text", async () => {
      const completion = " and then a long run of words that has to wrap onto further lines";
      const { root, field } = live(
        {
          complete: completes(completion),
          completionDelay: delay,
          defaultValue: ["Ask ", { type: "mention", value: "ada", label: "Ada Lovelace" }],
        },
        "16rem",
      );
      await userEvent.click(field);
      await typeInto(field, "{Control>}{End}{/Control}");
      await ghostShows(completion);
      await vi.waitFor(() => expect(root.hasAttribute("data-multiline")).toBe(true));
      await frame();
      const caret = caretRect();
      const start = ghostStart();
      expect(Math.abs(start.x - caret.x)).toBeLessThan(1);
      expect(Math.abs(start.y - caret.y)).toBeLessThan(1);
      const before = textRects(ghost()!).at(-1)!;
      const grown = field.getBoundingClientRect().height;
      await typeInto(field, "{Tab}");
      const after = textRects(field).at(-1)!;
      expect(Math.abs(after.right - before.right)).toBeLessThan(1);
      expect(Math.abs(after.bottom - before.bottom)).toBeLessThan(1);
      expect(Math.abs(field.getBoundingClientRect().height - grown)).toBeLessThan(1);
    });

    test("starts on the new line after a line break", async () => {
      const { field } = live({ complete: completes("Second line"), completionDelay: delay });
      await typeInto(field, "First{Shift>}{Enter}{/Shift}");
      await ghostShows("Second line");
      const first = textRects(field)[0]!;
      const start = ghostStart();
      expect(Math.abs(start.x - first.x)).toBeLessThan(1);
      expect(start.y).toBeGreaterThan(first.bottom);
      const lines = textRects(ghost()!);
      await typeInto(field, "{Tab}");
      const accepted = textRects(field).at(-1)!;
      expect(Math.abs(accepted.y - lines[0]!.y)).toBeLessThan(1);
    });

    test("grows the field for a completion of several lines and shrinks it after", async () => {
      const { field } = live({
        complete: completes(" one\ntwo\nthree"),
        completionDelay: delay,
      });
      const height = field.getBoundingClientRect().height;
      await typeInto(field, "Count");
      await ghostShows(" one\ntwo\nthree");
      const last = textRects(ghost()!).at(-1)!;
      expect(last.y - textRects(field)[0]!.y).toBeCloseTo(
        2 * parseFloat(getComputedStyle(field).lineHeight),
        0,
      );
      expect(field.getBoundingClientRect().bottom).toBeGreaterThan(last.bottom);
      expect(ghost()!.parentElement!.getBoundingClientRect().bottom).toBeGreaterThan(last.bottom);
      await typeInto(field, "{Escape}");
      expect(field.getBoundingClientRect().height).toBeCloseTo(height, 0);
    });

    test("stays at the caret and inside the field when the field scrolls", async () => {
      const long = "A line of words that fills the field. ".repeat(30);
      const { field } = live({
        complete: completes(" and ends here"),
        completionDelay: delay,
        defaultValue: [long],
      });
      await userEvent.click(field);
      await typeInto(field, "{Control>}{End}{/Control}x");
      await ghostShows(" and ends here");
      expect(field.scrollHeight).toBeGreaterThan(field.clientHeight);
      field.scrollTop -= 30;
      await frame();
      const caret = caretRect();
      const start = ghostStart();
      expect(Math.abs(start.x - caret.x)).toBeLessThan(1);
      expect(Math.abs(start.y - caret.y)).toBeLessThan(1);
      const clip = ghost()!.parentElement!.getBoundingClientRect();
      const box = field.getBoundingClientRect();
      expect(clip.top).toBeGreaterThanOrEqual(box.top);
      expect(clip.bottom).toBeLessThanOrEqual(box.bottom);
    });

    test("starts at the caret in right-to-left text", async () => {
      document.body.dir = "rtl";
      try {
        const { field } = live({ complete: completes(" עולם"), completionDelay: delay });
        await typeInto(field, "שלום");
        await ghostShows(" עולם");
        expect(getComputedStyle(ghost()!).direction).toBe("rtl");
        const caret = caretRect();
        const start = ghostStart();
        expect(Math.abs(start.x - caret.x)).toBeLessThan(1);
        expect(Math.abs(start.y - caret.y)).toBeLessThan(1);
      } finally {
        document.body.removeAttribute("dir");
      }
    });

    test("takes its own description", async () => {
      const { field } = live({
        complete: completes(" Welt"),
        completionDelay: delay,
        completionLabel: (text) => `Vorschlag: ${text}`,
        "aria-describedby": "hint",
      } as Partial<PromptEditorContract>);
      await typeInto(field, "Hallo");
      await ghostShows(" Welt");
      const [hint, own] = field.getAttribute("aria-describedby")!.split(" ");
      expect(hint).toBe("hint");
      expect(document.getElementById(own!)!.textContent).toBe("Vorschlag: Welt");
    });

    test.runIf(server.browser === "chromium")(
      "shows the completion in GrayText in forced colors",
      async () => {
        await browserCommands.emulateForcedColors(true);
        try {
          const { field } = live({ complete: completes(" world"), completionDelay: delay });
          await typeInto(field, "Hello");
          await ghostShows(" world");
          const gray = document.createElement("span");
          gray.style.color = "GrayText";
          document.body.append(gray);
          expect(getComputedStyle(ghost()!).color).toBe(getComputedStyle(gray).color);
          expect(getComputedStyle(ghost()!).color).not.toBe(getComputedStyle(field).color);
        } finally {
          await browserCommands.emulateForcedColors(false);
        }
      },
    );

    test.each(["light", "dark"])(
      "passes axe with a completion showing in %s mode",
      async (mode) => {
        document.body.dataset.mode = mode;
        const { field } = live({ complete: completes(" world"), completionDelay: delay });
        await typeInto(field, "Hello");
        await ghostShows(" world");
        await expectNoViolations();
      },
    );
  });
}
