import "@culmen/css/conversation.css";
import "@culmen/css/message.css";
import "@culmen/css/prompt-editor.css";
import "@culmen/css/stack.css";
import spec from "@culmen/core/specs/prompt-editor";
import type { Attachment, PromptValue, QueuedPrompt } from "@culmen/core";
import { clockIcon, globeIcon, imageIcon } from "@culmen/icons";
import type { JSX } from "@solidjs/web";
import { createSignal, For, onCleanup, onSettled, Show } from "solid-js";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Conversation } from "../conversation/conversation.tsx";
import { LocaleProvider } from "../locale/locale.tsx";
import { Message } from "../message/message.tsx";
import { Stack } from "../stack/stack.tsx";
import { chatWidth } from "../story-support/chat-width.ts";
import { createReplay } from "../story-support/replay.tsx";
import { turns, type Turn } from "../story-support/retry-chat.ts";
import { PromptEditor } from "./prompt-editor.tsx";

const mentions = [
  { value: "upload.ts", label: "upload.ts", description: "src/upload.ts" },
  { value: "retry.ts", label: "retry.ts", description: "src/retry.ts" },
  { value: "retry.test.ts", label: "retry.test.ts", description: "src/retry.test.ts" },
  { value: "maya", label: "Maya Chen", description: "Reviewer" },
];

const commands = [
  { value: "explain", label: "explain", description: "Explain the selected code" },
  { value: "fix", label: "fix", description: "Propose a fix for a failing test" },
  { value: "test", label: "test", description: "Write tests for a file" },
  { value: "summarize", label: "summarize", description: "Summarize this thread" },
];

const templates = [
  {
    value: "bug",
    label: "Bug report",
    description: "Find the cause of a failure",
    text: "Find out why {{what fails}} fails since {{version or date}}.\n\nExpected: {{what should happen}}\nSeen: {{what happens}}",
  },
  {
    value: "review",
    label: "Review a change",
    description: "Look for risks before a merge",
    text: "Review {{pull request}} for {{what matters most}}. List the risks first.",
  },
  {
    value: "release",
    label: "Release notes",
    description: "Say what is new to customers",
    text: "Write release notes for {{version}} in plain words.",
  },
];

const models = [
  { value: "fast", label: "Fast" },
  { value: "deep", label: "Deep" },
];

const efforts = [
  { value: "low", label: "Low", description: "Quick answers to simple questions" },
  { value: "medium", label: "Medium", description: "Enough for most work" },
  { value: "high", label: "High", description: "Slower, for hard problems" },
];

const draft: PromptValue = [
  { type: "command", value: "fix", label: "fix" },
  " the retry in ",
  { type: "mention", value: "upload.ts", label: "upload.ts" },
  " and ask ",
  { type: "mention", value: "maya", label: "Maya Chen" },
  " to review it. Compare with ",
  { type: "mention", value: "pr-412", label: "PR 412", status: "pending" },
  " from ",
  { type: "mention", value: "alex", label: "Alex", status: "unresolved" },
  ".",
];

const segmentText = (segment: PromptValue[number]) =>
  typeof segment === "string" ? segment : segment.label;

const meta = {
  title: "Components/Conversation/PromptEditor",
  component: PromptEditor,
  parameters: { spec },
  args: {
    "aria-label": "Message the assistant",
    placeholder: "Ask about your code",
    onSubmit: fn(),
    onStop: fn(),
    onValueChange: fn(),
    onModelChange: fn(),
  },
  render: (args) => (
    <Stack style={{ "inline-size": chatWidth }}>
      <PromptEditor {...args} />
    </Stack>
  ),
} satisfies Meta<typeof PromptEditor>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const MentionsAndCommands: Story = {
  args: {
    mentions,
    commands,
    models,
    model: "fast",
    placeholder: "Type @ to mention a file or a person, / for a command",
  },
};

export const Templates: Story = {
  args: { commands, templates, placeholder: "Type / for a command or a template" },
};

export const Stacked: Story = {
  args: { layout: "stacked", onAttach: fn(), models, model: "fast" },
};

export const Effort: Story = {
  args: { onAttach: fn(), models, model: "deep", efforts, effort: "medium" },
};

export const Emoji: Story = {
  args: {
    emoji: true,
    onAttach: fn(),
    placeholder: "Pick an emoji, or type :rocket",
  },
};

export const DraftWithTokens: Story = {
  args: { mentions, commands, defaultValue: draft },
};

const uploads: Attachment[] = [
  { id: "trace", name: "upload-trace.log", size: 48_200, type: "text/plain" },
  {
    id: "chart",
    name: "retry-chart.png",
    size: 1_240_000,
    type: "image/png",
    status: "uploading",
    progress: 0.4,
  },
  {
    id: "recording",
    name: "screen-recording.mov",
    size: 84_000_000,
    type: "video/quicktime",
    status: "failed",
    error: "Larger than the 50 MB limit",
  },
];

export const UploadingAndFailedFiles: Story = {
  args: {
    defaultValue: ["Why does the upload in this trace stop after one try?"],
    accept: ".log,.ts,image/*,video/*",
    maxFiles: 4,
    maxFileSize: 50_000_000,
  },
  render: (args) => {
    const [attachments, setAttachments] = createSignal<readonly Attachment[]>(uploads);
    let next = 0;
    return (
      <Stack style={{ "inline-size": chatWidth }}>
        <PromptEditor
          {...args}
          attachments={attachments()}
          onAttach={(files) =>
            setAttachments((current) => [
              ...current,
              ...files.map((file) => ({
                id: `picked-${next++}`,
                name: file.name,
                size: file.size,
                type: file.type,
              })),
            ])
          }
          onRemoveAttachment={(id) =>
            setAttachments((current) => current.filter((attachment) => attachment.id !== id))
          }
        />
      </Stack>
    );
  },
};

export const StopReply: Story = {
  args: { streaming: true, models, model: "deep" },
};

export const Disabled: Story = {
  args: {
    disabled: true,
    mentions,
    models,
    model: "fast",
    onAttach: fn(),
    placeholder: "Sign in to ask the assistant",
  },
};

export const QueuedMessages: Story = {
  args: {
    streaming: true,
    onQueue: fn(),
    onRemoveQueued: fn(),
    defaultValue: ["Also check the timeout"],
  },
  render: (args) => {
    const [queue, setQueue] = createSignal<readonly QueuedPrompt[]>([
      { id: "tests", text: "Then write a test for the longest wait" },
      { id: "notes", text: "Summarize the change for the release notes, in two sentences" },
    ]);
    let next = 0;
    return (
      <Stack style={{ "inline-size": chatWidth }}>
        <PromptEditor
          {...args}
          queue={queue()}
          onQueue={(value, text, choices) => {
            setQueue((waiting) => [
              ...waiting,
              { id: `next-${next++}`, text: value.map(segmentText).join("") },
            ]);
            args.onQueue?.(value, text, choices);
          }}
          onRemoveQueued={(id, details) => {
            setQueue((waiting) => waiting.filter((prompt) => prompt.id !== id));
            args.onRemoveQueued?.(id, details);
          }}
        />
      </Stack>
    );
  },
};

export const Tools: Story = {
  args: {
    onAttach: fn(),
    onActiveToolsChange: fn(),
    tools: [
      { id: "web", label: "Web search", icon: globeIcon, description: "Read pages on the web" },
      { id: "image", label: "Create an image", icon: imageIcon },
    ],
    defaultActiveTools: ["web"],
  },
};

const better =
  "Rewrite the upload retry so that it waits longer after each failure, stops after five tries, and tells the person when it gives up.";

export const SpeakOrImprove: Story = {
  args: {
    defaultValue: ["make upload retry better"],
    maxPasteLength: 2000,
    formatting: true,
    dictate: async function* (sound) {
      let text = "";
      const words = "and add a test for the longest wait".split(" ");
      for await (const _ of sound) yield (text = `${text} ${words.shift() ?? ""}`.trim());
      yield [text, ...words].join(" ");
    },
    improve: async function* () {
      for (const word of better.split(/(?<= )/)) {
        await new Promise((resolve) => setTimeout(resolve, 60));
        yield word;
      }
    },
  },
};

export const ChangeTheQueue: Story = {
  args: { streaming: true, onQueue: fn(), onSteer: fn(), onSendQueued: fn() },
  render: (args) => {
    const [queue, setQueue] = createSignal<readonly QueuedPrompt[]>([
      { id: "tests", text: "Then write a test for the longest wait" },
      { id: "notes", text: "Summarize the change for the release notes" },
    ]);
    let next = 0;
    const take = (id: string) =>
      setQueue((waiting) => waiting.filter((prompt) => prompt.id !== id));
    return (
      <Stack style={{ "inline-size": chatWidth }}>
        <PromptEditor
          {...args}
          queue={queue()}
          onQueue={(value) =>
            setQueue((waiting) => [
              ...waiting,
              { id: `next-${next++}`, text: value.map(segmentText).join(""), value },
            ])
          }
          onRemoveQueued={take}
          onEditQueued={take}
          onSendQueued={(id) => {
            take(id);
            args.onSendQueued?.(id);
          }}
          onQueueOrderChange={(order) =>
            setQueue((waiting) => order.map((id) => waiting.find((prompt) => prompt.id === id)!))
          }
        />
      </Stack>
    );
  },
};

export const FormattingAndSendLater: Story = {
  args: {
    "aria-label": "Message the uploads channel",
    placeholder: "Message the uploads channel",
    mentions,
    formatting: "open",
    sendOptions: [
      { id: "tomorrow", label: "Tomorrow at 9:00", icon: clockIcon, onSelect: fn() },
      { id: "monday", label: "Monday at 9:00", icon: clockIcon, onSelect: fn() },
    ],
    defaultValue: [
      "The retry is **ready to test**. ",
      { type: "mention", value: "maya", label: "Maya Chen" },
      " can you try `upload.ts`?",
    ],
  },
};

const german = {
  "promptInput.submit": "Senden",
  "promptInput.stop": "Stoppen",
  "promptInput.attach": "Dateien anhängen",
  "promptInput.model": "Modell",
  "promptInput.addToQueue": "Nach dieser Antwort senden",
  "promptInput.queue": "Nächste Nachrichten",
  "promptInput.queued": { one: "{count} Nachricht wartet", other: "{count} Nachrichten warten" },
  "promptInput.unqueue": "Aus der Warteschlange entfernen: {text}",
  "promptEditor.formatting": "Formatierung",
  "promptEditor.bold": "Fett",
  "promptEditor.italic": "Kursiv",
  "promptEditor.strikethrough": "Durchgestrichen",
  "promptEditor.code": "Code",
  "promptEditor.link": "Link",
  "promptEditor.list": "Aufzählung",
  "promptEditor.list-numbers": "Nummerierte Liste",
  "promptEditor.quote": "Zitat",
  "promptEditor.sendOptions": "Weitere Sendeoptionen",
  "promptEditor.mentions": "Erwähnungen",
  "promptEditor.commands": "Befehle",
  "promptEditor.mention": "Erwähnung",
  "promptEditor.command": "Befehl",
  "promptEditor.pendingToken": "{type}, wird geladen",
  "promptEditor.unresolvedToken": "{type}, nicht zugeordnet",
  "promptEditor.loading": "Wird geladen",
  "promptEditor.options": {
    one: "{count} Option. Mit Eingabe einfügen.",
    other: "{count} Optionen. Mit Pfeiltasten wählen, mit Eingabe einfügen.",
  },
  "attachments.label": "Anhänge",
  "attachments.remove": "{name} entfernen",
  "attachments.uploading": "Wird hochgeladen, {percent}",
  "promptEditor.completion": "Vorschlag, mit Tab übernehmen, mit Escape verwerfen: {text}",
  "promptEditor.completionInserted": "{text} eingefügt",
  "promptEditor.suggestions": "Vorschläge",
  "promptEditor.pastedFile": "Eingefügter Text.txt",
  "promptEditor.pastedAsFile": "Der eingefügte Text wurde als {name} angehängt",
};

export const German: Story = {
  args: {
    "aria-label": "Nachricht an den Assistenten",
    placeholder: "Frag etwas zu deinem Code",
    mentions,
    commands,
    models: [
      { value: "fast", label: "Schnell" },
      { value: "deep", label: "Gründlich" },
    ],
    model: "fast",
    defaultValue: [
      "Erkläre ",
      { type: "mention", value: "retry.ts", label: "retry.ts" },
      " für ",
      { type: "mention", value: "maya", label: "Maya Chen" },
    ],
    attachments: [{ ...uploads[1]!, progress: 0.75 }],
    onAttach: fn(),
  },
  render: (args) => (
    <LocaleProvider locale="de-DE" messages={german}>
      <Stack style={{ "inline-size": chatWidth }}>
        <PromptEditor {...args} />
      </Stack>
    </LocaleProvider>
  ),
};

export const LiveChat: Story = {
  render: (args) => {
    const replies = [turns[3]!.text, turns[5]!.text].map((text) => createReplay(text, 90));
    const [history, setHistory] = createSignal<Turn[]>(turns.slice(0, 2));
    const [current, setCurrent] = createSignal(-1);
    const [attachments, setAttachments] = createSignal<readonly Attachment[]>([]);
    const live = () => replies[current()];
    const timers = new Set<ReturnType<typeof setInterval>>();
    onCleanup(() => timers.forEach(clearInterval));
    let next = 0;
    const upload = (file: File) => {
      const id = `file-${next++}`;
      setAttachments((list) => [
        ...list,
        { id, name: file.name, size: file.size, type: file.type, status: "uploading", progress: 0 },
      ]);
      const timer = setInterval(() => {
        setAttachments((list) =>
          list.map((attachment) => {
            if (attachment.id !== id) return attachment;
            const progress = Math.min(1, (attachment.progress ?? 0) + 0.25);
            if (progress < 1) return { ...attachment, progress };
            clearInterval(timer);
            timers.delete(timer);
            return { id, name: file.name, size: file.size, type: file.type };
          }),
        );
      }, 300);
      timers.add(timer);
    };
    return (
      <Stack gap="2" style={{ "inline-size": chatWidth, "block-size": "28rem" }}>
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
        <PromptEditor
          {...args}
          mentions={mentions}
          commands={commands}
          models={models}
          model="fast"
          placeholder="Ask a follow-up, @ to mention, / for a command"
          attachments={attachments()}
          onAttach={(files) => files.forEach(upload)}
          onRemoveAttachment={(id) =>
            setAttachments((list) => list.filter((attachment) => attachment.id !== id))
          }
          streaming={live()?.streaming() ?? false}
          onSubmit={(value, text) => {
            const previous = live();
            const reply = (current() + 1) % replies.length;
            const label = value
              .map((segment) => (typeof segment === "string" ? segment : segment.label))
              .join("");
            const files = attachments().map((attachment) => attachment.name);
            setHistory((earlier) => [
              ...earlier,
              ...(previous ? [{ from: "assistant" as const, text: previous.text() }] : []),
              { from: "user", text: label.trim() || files.join(", ") },
            ]);
            setAttachments([]);
            setCurrent(reply);
            replies[reply]!.start();
            args.onSubmit?.(value, text);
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

export const SuggestionsBeforeTyping: Story = {
  args: {
    mentions,
    commands,
    suggestions: [
      "Why does the upload stop after one retry?",
      "Summarize what changed this week",
      "Write tests for retry.ts",
    ],
  },
};

export const History: Story = {
  render: (args) => {
    const [sent, setSent] = createSignal<readonly PromptValue[]>([
      ["Why does the upload stop after one retry?"],
      [
        { type: "command", value: "test", label: "test" },
        " the backoff in ",
        { type: "mention", value: "retry.ts", label: "retry.ts" },
      ],
    ]);
    return (
      <Stack style={{ "inline-size": chatWidth }}>
        <PromptEditor
          {...args}
          mentions={mentions}
          commands={commands}
          history={sent()}
          placeholder="Press Up for your earlier prompts"
          onSubmit={(value, text) => {
            setSent((earlier) => [...earlier, value]);
            args.onSubmit?.(value, text);
          }}
        />
      </Stack>
    );
  },
};

export const LongPaste: Story = {
  render: (args) => {
    const [attachments, setAttachments] = createSignal<readonly Attachment[]>([]);
    let next = 0;
    return (
      <Stack style={{ "inline-size": chatWidth }}>
        <PromptEditor
          {...args}
          placeholder="Paste a log longer than 2,000 characters"
          maxPasteLength={2000}
          maxFileSize={1_000_000}
          attachments={attachments()}
          onAttach={(files) =>
            setAttachments((current) => [
              ...current,
              ...files.map((file) => ({
                id: `pasted-${next++}`,
                name: file.name,
                size: file.size,
                type: file.type,
              })),
            ])
          }
          onRemoveAttachment={(id) =>
            setAttachments((current) => current.filter((attachment) => attachment.id !== id))
          }
        />
      </Stack>
    );
  },
};

const completing = (text: string) => () => Promise.resolve(text);

function FocusAtEnd(props: { children: JSX.Element }) {
  let box!: HTMLDivElement;
  onSettled(() => {
    const field = box.querySelector<HTMLElement>(".culmen-prompt-editor__field")!;
    field.focus();
    getSelection()!.selectAllChildren(field);
    getSelection()!.collapseToEnd();
  });
  return (
    <div ref={box} style={{ "inline-size": chatWidth }}>
      {props.children}
    </div>
  );
}

const focused: NonNullable<Story["render"]> = (args) => (
  <FocusAtEnd>
    <PromptEditor {...args} />
  </FocusAtEnd>
);

export const Completion: Story = {
  args: {
    mentions,
    defaultValue: [
      "Why does the retry in ",
      { type: "mention", value: "upload.ts", label: "upload.ts" },
      " stop",
    ],
    complete: completing(" after the first attempt?"),
    completionDelay: 0,
  },
  render: focused,
};

export const CompletionOverLines: Story = {
  args: {
    defaultValue: ["Summarize the failing tests"],
    complete: completing(
      " in retry.test.ts, say which change broke them and propose the smallest fix that makes them pass again",
    ),
    completionDelay: 0,
  },
  render: focused,
};

export const RightToLeftCompletion: Story = {
  args: {
    "aria-label": "اكتب رسالة إلى المساعد",
    placeholder: "اسأل عن الكود",
    submitLabel: "إرسال",
    defaultValue: ["لماذا يتوقف"],
    complete: completing(" الرفع بعد المحاولة الأولى؟"),
    completionDelay: 0,
  },
  render: (args) => (
    <FocusAtEnd>
      <Stack dir="rtl" lang="ar">
        <PromptEditor {...args} />
      </Stack>
    </FocusAtEnd>
  ),
};

const questions = [
  "Why does the upload stop after one retry?",
  "Why does the retry wait the same time between attempts?",
  "Explain how the retry backs off and when it gives up",
  "Write tests for the retry backoff in retry.ts",
  "Summarize what changed in the upload flow this week",
];

const completeQuestion = (
  { text }: { text: string },
  signal: AbortSignal,
): Promise<string | undefined> =>
  new Promise((resolve) => {
    const typed = text.toLowerCase();
    const match = questions.find(
      (question) => question.length > text.length && question.toLowerCase().startsWith(typed),
    );
    const timer = setTimeout(resolve, 300, match?.slice(text.length));
    signal.addEventListener("abort", () => clearTimeout(timer));
  });

export const LiveCompletions: Story = {
  args: {
    mentions,
    commands,
    complete: completeQuestion,
    placeholder: "Start with Why, Explain, Write or Summarize",
  },
};
