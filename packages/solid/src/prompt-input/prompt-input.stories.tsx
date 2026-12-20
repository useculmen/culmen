import "@culmen/css/button.css";
import "@culmen/css/conversation.css";
import "@culmen/css/message.css";
import "@culmen/css/prompt-input.css";
import "@culmen/css/stack.css";
import spec from "@culmen/core/specs/prompt-input";
import fileIconSprite from "@culmen/icons/files.svg?url";
import iconSprite from "@culmen/icons/sprite.svg?url";
import { createSignal, For, Show } from "solid-js";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "../button/button.tsx";
import { Conversation } from "../conversation/conversation.tsx";
import { FileIconProvider } from "../file-icon/file-icon.tsx";
import { IconProvider } from "../icon/icon.tsx";
import { Message } from "../message/message.tsx";
import { Stack } from "../stack/stack.tsx";
import { createReplay } from "../story-support/replay.tsx";
import { turns, type Turn } from "../story-support/retry-chat.ts";
import { PromptInput } from "./prompt-input.tsx";

const mentions = [
  { value: "upload.ts", label: "src/upload.ts", description: "File" },
  { value: "retry.ts", label: "src/retry.ts", description: "File" },
  { value: "retry.test.ts", label: "src/retry.test.ts", description: "File" },
  { value: "maya", label: "Maya Chen", description: "Reviewer" },
];

const commands = [
  { value: "explain", label: "Explain", description: "Explain the selected code" },
  { value: "fix", label: "Fix", description: "Propose a fix for a failing test" },
  { value: "test", label: "Test", description: "Write tests for a file" },
  { value: "summarize", label: "Summarize", description: "Summarize this thread" },
];

const models = [
  { value: "fast", label: "Fast" },
  { value: "deep", label: "Deep" },
];

const meta = {
  title: "AI/PromptInput",
  component: PromptInput,
  parameters: { spec },
  args: {
    "aria-label": "Message the assistant",
    placeholder: "Ask about your code",
    onSubmit: fn(),
    onStop: fn(),
    onValueChange: fn(),
    onModelChange: fn(),
    onReject: fn(),
  },
  decorators: [
    (Story) => (
      <IconProvider sprite={iconSprite}>
        <FileIconProvider sprite={fileIconSprite}>{Story()}</FileIconProvider>
      </IconProvider>
    ),
  ],
  render: (args) => (
    <Stack style={{ "inline-size": "22rem" }}>
      <PromptInput {...args} />
    </Stack>
  ),
} satisfies Meta<typeof PromptInput>;

export default meta;

type Story = StoryObj<typeof meta>;

export const EmptyPrompt: Story = {};

export const DraftPrompt: Story = {
  args: {
    defaultValue: "My upload gives up after the first failure.\nHow do I retry it with backoff?",
  },
};

export const MentionFiles: Story = {
  args: { mentions, placeholder: "Type @ to mention a file or a person" },
};

export const SlashCommands: Story = {
  args: { commands, placeholder: "Type / for commands" },
};

const sampleFiles = () => [
  new File(["export const retry = () => {};"], "retry.ts", { type: "text/x-typescript" }),
  new File(["upload failed: 503"], "server.log", { type: "text/plain" }),
  new File(["MZ"], "setup.exe", { type: "application/x-msdownload" }),
  new File([new Uint8Array(6_000_000)], "screen-capture.png", { type: "image/png" }),
];

export const AttachFiles: Story = {
  args: { attachable: true, accept: ".ts,.log,.txt,image/*", maxFiles: 4, maxFileSize: 5_000_000 },
  render: (args) => {
    let host!: HTMLDivElement;
    const drop = () => {
      const data = new DataTransfer();
      for (const file of sampleFiles()) data.items.add(file);
      host
        .querySelector("form")!
        .dispatchEvent(
          new DragEvent("drop", { dataTransfer: data, bubbles: true, cancelable: true }),
        );
    };
    return (
      <Stack gap="3" style={{ "inline-size": "22rem" }}>
        <Stack direction="row">
          <Button variant="outline" size="sm" onClick={drop}>
            Drop four files
          </Button>
        </Stack>
        <div ref={host}>
          <PromptInput {...args} />
        </div>
      </Stack>
    );
  },
};

export const PickModel: Story = {
  args: { models },
  render: (args) => {
    const [model, setModel] = createSignal("fast");
    return (
      <Stack style={{ "inline-size": "22rem" }}>
        <PromptInput
          {...args}
          model={model()}
          onModelChange={(next) => {
            setModel(next);
            args.onModelChange?.(next);
          }}
        />
      </Stack>
    );
  },
};

export const Disabled: Story = {
  args: {
    disabled: true,
    attachable: true,
    models,
    model: "fast",
    placeholder: "Sign in to ask the assistant",
  },
};

export const StopReply: Story = {
  args: { streaming: true },
};

export const SendAndStop: Story = {
  render: (args) => {
    const replies = [turns[3]!.text, turns[5]!.text].map((text) => createReplay(text, 90));
    const [history, setHistory] = createSignal<Turn[]>(turns.slice(0, 2));
    const [current, setCurrent] = createSignal(-1);
    const live = () => replies[current()];
    return (
      <Stack gap="2" style={{ "inline-size": "22rem", "block-size": "26rem" }}>
        <Conversation aria-label="Conversation about retrying uploads">
          <For each={history()}>
            {(turn) => (
              <Message from={turn.from} author={turn.from === "user" ? "You" : "Assistant"}>
                {turn.text}
              </Message>
            )}
          </For>
          <Show when={live()}>
            {(reply) => (
              <Message author="Assistant" streaming={reply().streaming()}>
                {reply().text()}
              </Message>
            )}
          </Show>
        </Conversation>
        <PromptInput
          {...args}
          mentions={mentions}
          commands={commands}
          attachable
          models={models}
          model="fast"
          placeholder="Ask a follow-up"
          streaming={live()?.streaming() ?? false}
          onSubmit={(prompt, files) => {
            const previous = live();
            const next = (current() + 1) % replies.length;
            setHistory((earlier) => [
              ...earlier,
              ...(previous ? [{ from: "assistant" as const, text: previous.text() }] : []),
              { from: "user", text: prompt || files.map((file) => file.name).join(", ") },
            ]);
            setCurrent(next);
            replies[next]!.start();
            args.onSubmit?.(prompt, files);
          }}
          onStop={() => {
            live()?.stop();
            args.onStop?.();
          }}
        />
      </Stack>
    );
  },
};
