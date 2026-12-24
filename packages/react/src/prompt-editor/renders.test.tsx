import "@culmen/css/prompt-editor.css";
import type { Attachment, PromptValue, QueuedPrompt } from "@culmen/core";
import { useState, type ReactNode } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { Attachments } from "../attachments/attachments.tsx";
import { EmojiPicker } from "../emoji-picker/emoji-picker.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { ActionMenu } from "../menu/action-menu.tsx";
import { ModelPicker } from "../model-picker/model-picker.tsx";
import { QueuedPrompts } from "../prompt-input/queued-prompts.tsx";
import { mount } from "../story-support/mount.tsx";
import { Root as ToolbarRoot } from "../toolbar/toolbar.tsx";
import { VoiceInput } from "../voice-input/voice-input.tsx";
import { AddMenu } from "./add-menu.tsx";
import { Field } from "./field.tsx";
import { PromptEditor } from "./prompt-editor.tsx";
import type { PromptEditorProps } from "./types.ts";

vi.mock("../attachments/attachments.tsx", { spy: true });
vi.mock("../emoji-picker/emoji-picker.tsx", { spy: true });
vi.mock("../icon-button/icon-button.tsx", { spy: true });
vi.mock("../menu/action-menu.tsx", { spy: true });
vi.mock("../model-picker/model-picker.tsx", { spy: true });
vi.mock("../prompt-input/queued-prompts.tsx", { spy: true });
vi.mock("../toolbar/toolbar.tsx", { spy: true });
vi.mock("../voice-input/voice-input.tsx", { spy: true });
vi.mock("./add-menu.tsx", { spy: true });
vi.mock("./field.tsx", { spy: true });
vi.mock("./prompt-editor.tsx", { spy: true });

const steady = {
  Attachments,
  EmojiPicker,
  IconButton,
  ActionMenu,
  ModelPicker,
  QueuedPrompts,
  ToolbarRoot,
  VoiceInput,
  AddMenu,
};

const text = "Fix the retry in it.";

const freshProps = () =>
  ({
    "aria-label": "Prompt",
    formatting: "open",
    emoji: true,
    mentions: [{ value: "ada", label: "Ada" }],
    models: [
      { value: "fast", label: "Fast" },
      { value: "deep", label: "Deep" },
    ],
    model: "fast",
    tools: [{ id: "web", label: "Web search" }],
    activeTools: ["web"],
    attachments: [{ id: "a", name: "a.txt", size: 10, type: "text/plain" }] satisfies Attachment[],
    queue: [{ id: "one", text: "First" }] satisfies QueuedPrompt[],
    sendOptions: [{ id: "later", label: "Later", onSelect: () => {} }],
    transcribe: async () => "",
    improve: async () => "",
    removeFileLabel: (name) => `Remove ${name}`,
    onSubmit: () => {},
    onAttach: () => {},
    onRemoveAttachment: () => {},
    onRemoveQueued: () => {},
    onEditQueued: () => {},
    onQueueOrderChange: () => {},
    onModelChange: () => {},
  }) satisfies PromptEditorProps;

function Controlled() {
  const [value, setValue] = useState<PromptValue>([]);
  return <PromptEditor {...freshProps()} value={value} onValueChange={setValue} />;
}

let dispose: (() => void) | undefined;

afterEach(() => {
  dispose?.();
  dispose = undefined;
});

const typeInto = async (element: ReactNode, first = "a") => {
  dispose = mount(element, document.body);
  const field = document.querySelector<HTMLElement>(".culmen-prompt-editor__field")!;
  await vi.waitFor(() =>
    expect(document.querySelector(".culmen-prompt-editor__formatting")).not.toBeNull(),
  );
  await userEvent.click(field);
  if (first) await userEvent.keyboard(first);
  await vi.waitFor(() => expect(field.textContent).toBe(first));
  await new Promise((resolve) => setTimeout(resolve, 100));
  const before = Object.values(steady).map((part) => vi.mocked(part).mock.calls.length);
  vi.mocked(PromptEditor).mockClear();
  vi.mocked(Field).mockClear();
  await userEvent.keyboard(text);
  await vi.waitFor(() => expect(field.textContent).toBe(first + text));
  const rendered = Object.fromEntries(
    Object.entries(steady).map(([name, part], index) => [
      name,
      vi.mocked(part).mock.calls.length - before[index]!,
    ]),
  );
  return {
    roots: vi.mocked(PromptEditor).mock.calls.length,
    fields: vi.mocked(Field).mock.calls.length,
    rendered,
  };
};

const quiet = Object.fromEntries(Object.keys(steady).map((name) => [name, 0]));

describe("PromptEditor renders", () => {
  test("typing 20 characters renders nothing when the editor holds its own text", async () => {
    expect(text).toHaveLength(20);
    const counted = await typeInto(<PromptEditor {...freshProps()} />);
    expect(counted).toEqual({ roots: 0, fields: 0, rendered: quiet });
  });

  test("the first character renders the editor once and only the Send button", async () => {
    const { roots, fields, rendered } = await typeInto(<PromptEditor {...freshProps()} />, "");
    expect({ roots, fields }).toEqual({ roots: 1, fields: 0 });
    expect(rendered).toEqual({ ...quiet, IconButton: 1 });
  });

  test("typing 20 characters into an app's own state renders the text field alone", async () => {
    const { roots, fields, rendered } = await typeInto(<Controlled />);
    expect(rendered).toEqual(quiet);
    expect(roots).toBe(20);
    expect(fields).toBe(20);
  });
});
