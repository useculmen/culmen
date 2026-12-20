import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/prompt-editor";
import {
  propCases,
  type Attachment,
  type AttachmentRejection,
  type PromptOption,
  type PromptValue,
  type SpecProps,
} from "@culmen/core";
import { renderMarkup, structure, type Structure } from "./markup.ts";
import { expectNoAxeViolations as expectNoViolations } from "./overlay.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands as browserCommands, server, userEvent } from "vitest/browser";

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
  onValueChange?: (value: PromptValue, reason: string) => void;
  onSubmit?: (value: PromptValue, text: string) => void;
  onStop?: () => void;
  mentions?: Source;
  commands?: Source;
  attachments?: readonly Attachment[];
  accept?: string;
  maxFiles?: number;
  maxFileSize?: number;
  onAttach?: (files: File[]) => void;
  onReject?: (rejected: AttachmentRejection<File>[]) => void;
  onRemoveAttachment?: (id: string) => void;
  models?: readonly { value: string; label: string }[];
  model?: string;
  onModelChange?: (model: string) => void;
  start?: string;
  end?: string;
}

export type Render = (props: PromptEditorContract, container: HTMLElement) => () => void;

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

const models = [
  { value: "fast", label: "Fast" },
  { value: "deep", label: "Deep" },
];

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
  field: root.querySelector<HTMLElement>(".culmen-prompt-editor__field")!,
  submit: root.querySelector<HTMLButtonElement>(".culmen-prompt-input__submit")!,
  status: root.querySelector<HTMLElement>(".culmen-prompt-editor__status"),
});

const listbox = () => document.querySelector<HTMLElement>("[role=listbox]");
const options = () => [...document.querySelectorAll<HTMLElement>("[role=option]")];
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

export function describePromptEditor(render: Render, renderLive?: RenderLive) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (overrides: Partial<PromptEditorContract> = {}) => {
    disposers.push(render(defaults(overrides), host()));
    return parts(document.querySelector<HTMLFormElement>("form.culmen-prompt-editor")!);
  };

  const live = (overrides: Partial<PromptEditorContract> = {}, width?: string) => {
    const handle = renderLive!(defaults(overrides), host(width));
    disposers.push(handle.dispose);
    const found = parts(document.querySelector<HTMLFormElement>("form.culmen-prompt-editor")!);
    return { ...found, update: handle.update };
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
        disposers.push(renderMarkup(spec)(defaults(props), expected));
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
          const { root, submit } = mount();
          for (const element of [root, submit]) {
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
      expect(onValueChange).toHaveBeenLastCalledWith(["Hello"], "input-change");
      await userEvent.keyboard("{Enter}");
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith(["Hello"], "Hello");
      expect(onValueChange).toHaveBeenLastCalledWith([], "submit");
      expect(field.textContent).toBe("");
      expect(field.hasAttribute("data-empty")).toBe(true);
      expect(document.activeElement).toBe(field);
    });

    test("adds a line on Shift+Enter without sending", async () => {
      const onValueChange = vi.fn();
      const onSubmit = vi.fn();
      const { field } = live({ onValueChange, onSubmit });
      await typeInto(field, "One{Shift>}{Enter}{/Shift}Two");
      expect(onValueChange).toHaveBeenLastCalledWith(["One\nTwo"], "input-change");
      expect(onSubmit).not.toHaveBeenCalled();
    });

    test("ignores Enter while an input method composes", async () => {
      const onSubmit = vi.fn();
      const { field } = live({ onSubmit });
      await typeInto(field, "かな");
      field.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", isComposing: true, bubbles: true }),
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
      await userEvent.click(submit);
      expect(onSubmit).not.toHaveBeenCalled();
      update({ attachments: [{ ...ready("a.txt"), status: "error" }] });
      await typeInto(field, "{Enter}");
      expect(onSubmit).not.toHaveBeenCalled();
      update({ attachments: [ready("a.txt")] });
      await typeInto(field, "{Enter}");
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith(["   "], "   ");
    });

    test("stops a streaming reply from its button and never on Enter", async () => {
      const onSubmit = vi.fn();
      const onStop = vi.fn();
      const { field, submit } = live({ streaming: true, onSubmit, onStop });
      await typeInto(field, "Next question{Enter}");
      expect(onStop).not.toHaveBeenCalled();
      expect(field.textContent).toBe("Next question");
      expect(submit.textContent).toBe("Stop");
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
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith(["@ad"], "@ad");
    });

    test("speaks the option count once typing pauses, not on every keystroke", async () => {
      const { field, status } = live({ mentions });
      await typeInto(field, "@");
      expect(status!.textContent).toBe("");
      await userEvent.keyboard("h");
      expect(status!.textContent).toBe("");
      await vi.waitFor(() => expect(status!.textContent).toBe("1 option. Enter to insert it."));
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
        return Promise.resolve(
          mentions.filter((mention) => mention.label.toLowerCase().includes(query)),
        );
      });
      const { field } = live({ mentions: load });
      await typeInto(field, "@gr");
      await vi.waitFor(() => expect(optionLabels()).toEqual(["Grace Hopper"]));
      expect(load).toHaveBeenLastCalledWith("gr", expect.any(AbortSignal));
      expect(signals.slice(0, -1).every((signal) => signal.aborted)).toBe(true);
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
      expect(error()!.getAttribute("role")).toBe("alert");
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
      field.dispatchEvent(
        new ClipboardEvent("paste", {
          clipboardData: transfer(["c.txt", "d.txt"]),
          bubbles: true,
          cancelable: true,
        }),
      );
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
      field.dispatchEvent(
        new ClipboardEvent("paste", {
          clipboardData: transfer(["b.txt"]),
          bubbles: true,
          cancelable: true,
        }),
      );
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
      expect(onRemoveAttachment).toHaveBeenCalledWith("b.txt");
      expect(document.activeElement).toBe(remove("a.txt"));
      await userEvent.click(remove("a.txt"));
      await frame();
      expect(handle.root.querySelector(".culmen-attachments")).toBeNull();
      expect(document.activeElement).toBe(handle.field);
    });
  });

  describe("PromptEditor controls", () => {
    test("reports the chosen model and places extra controls around it", async () => {
      const onModelChange = vi.fn();
      const { root } = live({ models, model: "fast", onModelChange, start: "Tools", end: "Voice" });
      const select = root.querySelector("select")!;
      expect(select.value).toBe("fast");
      await userEvent.selectOptions(select, "deep");
      expect(onModelChange).toHaveBeenCalledWith("deep");
      const actions = root.querySelector(".culmen-prompt-input__actions")!;
      expect(actions.textContent).toBe("ToolsFastDeepVoiceSend");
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
      for (const control of root.querySelectorAll<HTMLButtonElement | HTMLSelectElement>(
        "button, select",
      ))
        expect(control.disabled).toBe(true);
      root.requestSubmit();
      expect(onSubmit).not.toHaveBeenCalled();
      expect(submit.disabled).toBe(true);
    });

    test("fits 320 CSS pixels with every control and long tokens", () => {
      const { root } = live(
        {
          models,
          model: "fast",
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
        "[data-token-type], button, select, .culmen-attachments__item, .culmen-prompt-editor__field",
      ))
        expect(element.getBoundingClientRect().right).toBeLessThanOrEqual(edge);
    });
  });
}
