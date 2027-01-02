import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/prompt-input";
import {
  propCases,
  type AttachmentRejection,
  type PromptOption,
  type QueuedPrompt,
  type SpecProps,
  type ChangeDetails,
} from "@culmen/core";
import axe from "axe-core";
import { commandEnter } from "./command-enter.ts";
import { drawnIcon, renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";
import { clipboardEvent } from "./clipboard.ts";

export interface PromptInputContract extends SpecProps<typeof spec> {
  "aria-label": string;
  submitLabel: string;
  placeholder?: string;
  defaultValue?: string;
  class?: string;
  attachable?: boolean;
  accept?: string;
  maxFiles?: number;
  maxFileSize?: number;
  commands?: readonly PromptOption[];
  mentions?: readonly PromptOption[];
  models?: readonly { value: string; label: string }[];
  model?: string;
  onModelChange?: (model: string) => void;
  onSubmit?: (prompt: string, files: readonly File[]) => void;
  onReject?: (rejected: AttachmentRejection<File>[]) => void;
  onStop?: () => void;
  queue?: readonly QueuedPrompt[];
  onQueue?: (prompt: string, files: readonly File[]) => void;
  onRemoveQueued?: (id: string, details: ChangeDetails) => void;
}

const extras = {
  attachable: true,
  commands: [
    { value: "summarize", label: "Summarize", description: "Summarize the thread" },
    { value: "search", label: "Search", description: "Search the docs" },
  ],
  mentions: [
    { value: "ada", label: "Ada Lovelace" },
    { value: "grace", label: "Grace Hopper" },
  ],
  models: [
    { value: "fast", label: "Fast" },
    { value: "deep", label: "Deep" },
  ],
  model: "fast",
};

const transfer = (files: readonly (string | File)[]) => {
  const data = new DataTransfer();
  for (const file of files)
    data.items.add(typeof file === "string" ? new File(["x"], file, { type: "text/plain" }) : file);
  return data;
};

const attachFiles = (root: HTMLElement, files: readonly (string | File)[]) => {
  const picker = root.querySelector<HTMLInputElement>(".culmen-prompt-input__picker")!;
  picker.files = transfer(files).files;
  picker.dispatchEvent(new Event("change", { bubbles: true }));
};

const dropFiles = (root: HTMLElement, files: readonly (string | File)[]) =>
  root.dispatchEvent(
    new DragEvent("drop", { dataTransfer: transfer(files), bubbles: true, cancelable: true }),
  );

const pasteFiles = (field: HTMLTextAreaElement, files: readonly (string | File)[]) =>
  field.dispatchEvent(clipboardEvent("paste", transfer(files)));

const names = (root: HTMLElement) =>
  [...root.querySelectorAll(".culmen-attachments__name")].map((name) => name.textContent);

export type Render = (props: PromptInputContract, container: HTMLElement) => () => void;

export const markSubmit = (container: HTMLElement, label: string, streaming = false) => {
  const submit = container.querySelector(".culmen-prompt-input__submit")!;
  submit.setAttribute("aria-label", label);
  if (streaming) submit.querySelector("use")!.setAttribute("href", "#stop");
};

export const renderPromptInputMarkup: Render = ({ submitLabel, ...props }, container) => {
  const dispose = renderMarkup(spec)(props, container);
  markSubmit(container, submitLabel, props.streaming);
  if (props.streaming)
    container.querySelector(".culmen-prompt-input__submit")!.removeAttribute("aria-disabled");
  return dispose;
};

const host = () => {
  const element = document.createElement("main");
  element.style.cssText =
    "inline-size: 24rem; padding: 1rem; background: var(--culmen-color-bg-canvas)";
  document.body.append(element);
  return element;
};

const label = (given: Partial<PromptInputContract>) => (given.streaming ? "Stop" : "Send");

export function describePromptInput(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (overrides: Partial<PromptInputContract> = {}) => {
    disposers.push(
      render(
        {
          "aria-label": "Prompt",
          placeholder: "Ask anything",
          submitLabel: label(overrides),
          ...overrides,
        },
        host(),
      ),
    );
    const root = document.querySelector<HTMLFormElement>("form.culmen-prompt-input")!;
    return {
      root,
      field: root.querySelector("textarea")!,
      submit: root.querySelector<HTMLButtonElement>(".culmen-prompt-input__submit")!,
    };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const cases = [{}, ...propCases(spec)];

  describe.each(["light", "dark"])("PromptInput in %s mode", (mode) => {
    test.each(cases.map((props) => [JSON.stringify(props), props] as const))(
      "%s passes axe",
      async (_, props) => {
        document.body.dataset.mode = mode;
        mount(props);
        const { violations } = await axe.run(document.body);
        expect(violations.map((violation) => violation.id)).toEqual([]);
      },
    );
  });

  describe.runIf(scripted).each(["light", "dark"])("PromptInput with extras in %s mode", (mode) => {
    test("passes axe with files attached and options open", async () => {
      document.body.dataset.mode = mode;
      const { root, field } = mount(extras);
      attachFiles(root, ["notes.txt"]);
      await userEvent.type(field, "/s");
      expect(root.querySelector("[role=listbox]")).not.toBeNull();
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("PromptInput spec conformance", () => {
    test.each(cases.map((props) => [JSON.stringify(props), props] as const))(
      "renders the markup in the spec with %s",
      (_, props) => {
        const { root } = mount(props);
        const expected = document.createElement("div");
        disposers.push(
          renderPromptInputMarkup(
            {
              ...props,
              "aria-label": "Prompt",
              placeholder: "Ask anything",
              submitLabel: label(props),
            },
            expected,
          ),
        );
        expect(structure(root)).toEqual(structure(expected.firstElementChild!));
      },
    );

    test("exposes every documented data attribute", () => {
      const { root } = mount({ streaming: true });
      for (const attribute of spec.dataAttributes) expect(root.hasAttribute(attribute)).toBe(true);
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount().root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the form and native attributes to the field", () => {
      const { root, field } = mount({ class: "app-composer" });
      expect(root.classList.contains("culmen-prompt-input")).toBe(true);
      expect(root.classList.contains("app-composer")).toBe(true);
      expect(field.getAttribute("aria-label")).toBe("Prompt");
      expect(field.placeholder).toBe("Ask anything");
    });

    test.each([
      [false, "Send", "arrow-up"],
      [true, "Stop", "stop"],
    ])("names the icon button by its label while streaming is %s", (streaming, name, icon) => {
      const { submit } = mount({ streaming });
      expect(submit.getAttribute("aria-label")).toBe(name);
      expect(drawnIcon(submit)).toBe(icon);
      expect(submit.textContent).toBe("");
    });

    test("meets the 24 by 24 CSS pixel target size", () => {
      const { width, height } = mount().submit.getBoundingClientRect();
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
    });
  });

  describe.runIf(scripted)("PromptInput behavior", () => {
    test("sends on Enter and clears the field", async () => {
      const onSubmit = vi.fn();
      const { field } = mount({ onSubmit });
      await userEvent.type(field, "Hello{Enter}");
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith("Hello", []);
      expect(field.value).toBe("");
      await userEvent.type(field, `Again${commandEnter}`);
      expect(onSubmit).toHaveBeenLastCalledWith("Again", []);
    });

    test("adds a line on Shift+Enter", async () => {
      const onSubmit = vi.fn();
      const { field } = mount({ onSubmit });
      await userEvent.type(field, "One{Shift>}{Enter}{/Shift}Two");
      expect(field.value).toBe("One\nTwo");
      expect(onSubmit).not.toHaveBeenCalled();
    });

    test("ignores Enter while composing text with an input method", () => {
      const onSubmit = vi.fn();
      const { field } = mount({ onSubmit });
      field.value = "かな";
      for (const composing of [{ isComposing: true }, { keyCode: 229 }])
        field.dispatchEvent(
          new KeyboardEvent("keydown", { key: "Enter", bubbles: true, ...composing }),
        );
      expect(onSubmit).not.toHaveBeenCalled();
    });

    test("leaves the keys to an input method while options are open", async () => {
      const { field, root } = mount({
        commands: ["plan", "review"].map((value) => ({ value, label: value })),
      });
      await userEvent.type(field, "/");
      await expect.poll(() => root.querySelectorAll("[role=option]").length).toBe(2);
      const chosen = field.getAttribute("aria-activedescendant");
      for (const key of ["ArrowDown", "Enter"]) {
        const event = new KeyboardEvent("keydown", {
          key,
          isComposing: true,
          bubbles: true,
          cancelable: true,
        });
        field.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(false);
      }
      await Promise.resolve();
      expect(field.value).toBe("/");
      expect(field.getAttribute("aria-activedescendant")).toBe(chosen);
    });

    test("sends what it shows after its form is reset", async () => {
      const onSubmit = vi.fn();
      const { field, root } = mount({ onSubmit, defaultValue: "Hello" });
      await userEvent.type(field, " there");
      root.closest("form")!.reset();
      await expect.poll(() => field.value).toBe("Hello");
      await userEvent.type(field, "{Enter}");
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith("Hello", []);
    });

    test("does not send an empty prompt", async () => {
      const onSubmit = vi.fn();
      const { field, submit } = mount({ onSubmit });
      await userEvent.type(field, "   {Enter}");
      submit.focus();
      await userEvent.keyboard("{Enter}");
      expect(onSubmit).not.toHaveBeenCalled();
    });

    test("shows Send as unavailable until there is something to send", async () => {
      const { root, field, submit } = mount({ attachable: true });
      const color = () => getComputedStyle(submit).backgroundColor;
      const gray = color();
      expect(submit.getAttribute("aria-disabled")).toBe("true");
      await userEvent.type(field, "Hi");
      await expect.poll(() => submit.hasAttribute("aria-disabled")).toBe(false);
      await expect.poll(color).not.toBe(gray);
      await userEvent.clear(field);
      await expect.poll(() => submit.getAttribute("aria-disabled")).toBe("true");
      await expect.poll(color).toBe(gray);
      attachFiles(root, ["notes.txt"]);
      await expect.poll(() => submit.hasAttribute("aria-disabled")).toBe(false);
    });

    test("stops a streaming reply from its button and never on Enter", async () => {
      const onSubmit = vi.fn();
      const onStop = vi.fn();
      const { field, submit } = mount({ streaming: true, onSubmit, onStop });
      await userEvent.type(field, "Next question{Enter}");
      expect(onStop).not.toHaveBeenCalled();
      expect(field.value).toBe("Next question");
      await userEvent.click(submit);
      expect(onStop).toHaveBeenCalledOnce();
      expect(onSubmit).not.toHaveBeenCalled();
      expect(submit.getAttribute("aria-label")).toBe("Stop");
    });
  });

  describe.runIf(scripted)("PromptInput extras", () => {
    test("sends attached files, removes one and clears them after sending", async () => {
      const onSubmit = vi.fn();
      const { root, field } = mount({ ...extras, onSubmit });
      attachFiles(root, ["a.txt", "b.txt"]);
      await userEvent.click(
        await vi.waitFor(() => {
          const remove = root.querySelector<HTMLElement>("[aria-label='Remove a.txt']");
          if (!remove) throw new Error("no file chip");
          return remove;
        }),
      );
      await userEvent.type(field, "{Enter}");
      expect(
        onSubmit.mock.calls.map(([prompt, files]) => [
          prompt,
          files.map((file: File) => file.name),
        ]),
      ).toEqual([["", ["b.txt"]]]);
      expect(root.querySelector(".culmen-attachments")).toBeNull();
    });

    test("shows the picture in an attached image, and an icon for any other file", async () => {
      const { root } = mount(extras);
      const drawing = '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="3"/>';
      attachFiles(root, [new File([drawing], "chart.svg", { type: "image/svg+xml" }), "a.txt"]);
      await expect.poll(() => root.querySelectorAll(".culmen-attachments img").length).toBe(1);
      expect(root.querySelectorAll(".culmen-attachments__item > .culmen-icon")).toHaveLength(1);
    });

    test("checks picked, dropped and pasted files, says why it turned some away and clears that on an edit or a send", async () => {
      const onReject = vi.fn();
      const { root, field } = mount({
        ...extras,
        accept: ".txt,image/*",
        maxFiles: 3,
        maxFileSize: 2000,
        onReject,
      });
      const error = () => root.querySelector(".culmen-prompt-input__error");
      attachFiles(root, ["a.txt", "run.exe"]);
      await vi.waitFor(() => expect(names(root)).toEqual(["a.txt"]));
      expect(error()!.getAttribute("role")).toBe("status");
      expect(error()!.textContent).toBe("run.exe is not a file type that can be attached.");
      expect(
        onReject.mock.calls[0]![0].map(({ file, reason }: AttachmentRejection<File>) => [
          file.name,
          reason,
        ]),
      ).toEqual([["run.exe", "type"]]);
      dropFiles(root, [new File(["x".repeat(2001)], "big.png", { type: "image/png" }), "b.txt"]);
      await vi.waitFor(() => expect(names(root)).toEqual(["a.txt", "b.txt"]));
      expect(error()!.textContent).toBe("big.png is larger than 2 kB.");
      pasteFiles(field, ["c.txt", "d.txt", "e.txt"]);
      await vi.waitFor(() => expect(names(root)).toEqual(["a.txt", "b.txt", "c.txt"]));
      expect(error()!.textContent).toBe("Only 3 files can be attached.");
      await userEvent.type(field, "x");
      expect(error()).toBeNull();
      attachFiles(root, ["f.exe"]);
      await vi.waitFor(() => expect(error()).not.toBeNull());
      await userEvent.keyboard("{Enter}");
      expect(error()).toBeNull();
    });

    test("takes no dropped or pasted files while disabled", async () => {
      const { root, field } = mount({ ...extras, disabled: true });
      dropFiles(root, ["a.txt"]);
      pasteFiles(field, ["b.txt"]);
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(root.querySelector(".culmen-attachments")).toBeNull();
    });

    test("returns focus to the field when the last file is removed", async () => {
      const { root, field } = mount(extras);
      attachFiles(root, ["a.txt"]);
      const remove = await vi.waitFor(() => {
        const button = root.querySelector<HTMLElement>("[aria-label='Remove a.txt']");
        if (!button) throw new Error("no file chip");
        return button;
      });
      await userEvent.click(remove);
      expect(root.querySelector(".culmen-attachments")).toBeNull();
      expect(document.activeElement).toBe(field);
    });

    test("inserts a command or mention from the keyboard without sending", async () => {
      const onSubmit = vi.fn();
      const { root, field } = mount({ ...extras, onSubmit });
      await userEvent.type(field, "/s");
      const options = () => [...root.querySelectorAll("[role=option]")];
      expect(options().map((option) => option.textContent)).toEqual([
        "/summarizeSummarize the thread",
        "/searchSearch the docs",
      ]);
      await userEvent.keyboard("{ArrowDown}");
      expect(field.getAttribute("aria-activedescendant")).toBe(options()[1]!.id);
      await userEvent.keyboard("{Enter}");
      await userEvent.type(field, "for @gr");
      await userEvent.keyboard("{Tab}");
      expect(field.value).toBe("/search for @grace ");
      expect(onSubmit).not.toHaveBeenCalled();
      await userEvent.type(field, "@{Escape}");
      expect(root.querySelector("[role=listbox]")).toBeNull();
    });

    test("queues the next message while a response streams and takes one back", async () => {
      const onQueue = vi.fn();
      const onStop = vi.fn();
      const onSubmit = vi.fn();
      const onRemoveQueued = vi.fn();
      const { root, field, submit } = mount({
        streaming: true,
        queue: [{ id: "one", text: "Then run the tests" }],
        onQueue,
        onStop,
        onSubmit,
        onRemoveQueued,
      });
      const add = () => root.querySelector<HTMLElement>("[aria-label='Send after this response']");
      expect(add()).toBeNull();
      expect(root.querySelector("[role=status]")!.textContent).toBe("1 message waits");
      await userEvent.type(field, "Next question{Enter}");
      expect(onQueue).toHaveBeenLastCalledWith("Next question", []);
      expect(field.value).toBe("");
      await userEvent.type(field, "And one more");
      await userEvent.click(add()!);
      expect(onQueue).toHaveBeenLastCalledWith("And one more", []);
      expect(document.activeElement).toBe(field);
      await userEvent.click(
        root.querySelector("[aria-label='Remove from the queue: Then run the tests']")!,
      );
      expect(onRemoveQueued).toHaveBeenCalledExactlyOnceWith(
        "one",
        expect.objectContaining({ reason: "remove-press" }),
      );
      expect(document.activeElement).toBe(field);
      await userEvent.type(field, "Not yet");
      const sent = onQueue.mock.calls.length;
      root
        .querySelector<HTMLElement>("[aria-label='Remove from the queue: Then run the tests']")!
        .focus();
      await userEvent.keyboard("{Enter>5/}");
      expect(onQueue).toHaveBeenCalledTimes(sent);
      expect(onSubmit).not.toHaveBeenCalled();
      expect(onStop).not.toHaveBeenCalled();
      await userEvent.click(submit);
      expect(onStop).toHaveBeenCalledOnce();
      expect((await axe.run(root)).violations).toEqual([]);
    });

    test("reports the chosen model", async () => {
      const onModelChange = vi.fn();
      const { root } = mount({ ...extras, onModelChange });
      const select = root.querySelector("select")!;
      expect(select.value).toBe("fast");
      await userEvent.selectOptions(select, "deep");
      expect(onModelChange).toHaveBeenCalledWith("deep", expect.anything());
    });
  });

  describe("PromptInput in forced colors", () => {
    test.runIf(server.browser === "chromium")(
      "keeps a visible boundary on the form and the button",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const { root, submit } = mount();
          for (const element of [root, submit]) {
            const style = getComputedStyle(element);
            expect(style.borderTopStyle).toBe("solid");
            expect(style.borderTopColor).not.toBe("rgba(0, 0, 0, 0)");
          }
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });
}
