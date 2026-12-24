import "@culmen/css/app-shell.css";
import "@culmen/css/agent-status.css";
import "@culmen/css/artifact-panel.css";
import "@culmen/css/button.css";
import "@culmen/css/code-block.css";
import "@culmen/css/command-palette.css";
import "@culmen/css/conversation.css";
import "@culmen/css/dialog.css";
import "@culmen/css/drawer.css";
import "@culmen/css/icon.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/kbd.css";
import "@culmen/css/shortcut-list.css";
import "@culmen/css/markdown.css";
import "@culmen/css/message.css";
import "@culmen/css/message-actions.css";
import "@culmen/css/prompt-editor.css";
import "@culmen/css/scope-switcher.css";
import "@culmen/css/sidebar.css";
import "@culmen/css/split-view.css";
import "@culmen/css/suggestions.css";
import "@culmen/css/tool-call.css";
import "@culmen/css/tooltip.css";
import { useShortcut, useShortcutHint } from "@ui-sdk/solid/shortcuts";
import type { ArtifactRow, PromptValue, Scope } from "@culmen/core";
import { globeIcon, terminalIcon } from "@culmen/icons";
import { urlText } from "@culmen/core/url-state";
import { createMemo, createSignal, flush, For, onCleanup, Show, untrack } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { AppShell } from "../app-shell/app-shell.tsx";
import { AgentStatus } from "../agent-status/agent-status.tsx";
import { ArtifactPanel } from "../artifact-panel/artifact-panel.tsx";
import { CodeBlock } from "../code-block/code-block.tsx";
import { CommandPalette } from "../command-palette/command-palette.tsx";
import { Conversation } from "../conversation/conversation.tsx";
import { Dialog } from "../dialog/dialog.tsx";
import { Icon } from "../icon/icon.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { Kbd } from "../kbd/kbd.tsx";
import { ShortcutList } from "../shortcut-list/shortcut-list.tsx";
import { Markdown } from "../markdown/markdown.tsx";
import { Message } from "../message/message.tsx";
import { MessageActions, type MessageRating } from "../message-actions/message-actions.tsx";
import { PromptEditor } from "../prompt-editor/prompt-editor.tsx";
import { ScopeSwitcher } from "../scope-switcher/scope-switcher.tsx";
import { Sidebar } from "../sidebar/sidebar.tsx";
import { SplitView } from "../split-view/split-view.tsx";
import { Suggestions } from "../suggestions/suggestions.tsx";
import { ToolCall } from "../tool-call/tool-call.tsx";
import { createUrlState } from "../url-state/url-state.ts";
import { ShortcutButton } from "./shortcut-button.tsx";
import { clearHash, hashLink, hashUrl } from "@culmen/conformance/samples/hash-url";
import { listClosed } from "@culmen/conformance/samples/list-closed";

const workspaces = [
  { value: "acme", label: "Acme Inc", description: "Team plan" },
  { value: "personal", label: "Personal", description: "Only you" },
] as const satisfies readonly Scope[];

type Workspace = (typeof workspaces)[number]["value"];

const files = [
  { value: "retry.ts", label: "retry.ts", description: "src/retry.ts" },
  { value: "upload.ts", label: "upload.ts", description: "src/upload.ts" },
  { value: "sidebar.tsx", label: "sidebar.tsx", description: "src/sidebar.tsx" },
];

const tools = [
  { id: "web", label: "Web search", icon: globeIcon, description: "Read pages on the web" },
  { id: "tests", label: "Run tests", icon: terminalIcon, description: "Run the project's tests" },
];

const commands = [
  { value: "explain", label: "explain", description: "Explain a file" },
  { value: "test", label: "test", description: "Write tests for a file" },
  { value: "summarize", label: "summarize", description: "Summarize this chat" },
];

const display = (value: PromptValue) =>
  value
    .map((part) =>
      typeof part === "string" ? part : `${part.type === "command" ? "/" : "@"}${part.label}`,
    )
    .join("")
    .trim();

interface Turn {
  from: "user" | "assistant";
  text: string;
  tool?: string;
}

interface Chat {
  id: string;
  workspace: Workspace;
  title: string;
  when: "Today" | "Earlier";
  turns: Turn[];
  artifact?: { row: ArtifactRow; language: string; code: Record<number, string> };
}

const firstRetry = `export async function retry(run, attempts = 3) {
  for (let attempt = 0; attempt < attempts; attempt++) {
    const result = await run();
    if (result.ok) return result;
  }
  throw new Error("The request failed after every attempt.");
}
`;

const retry = `export async function retry(run, attempts = 3) {
  for (let attempt = 0; attempt < attempts; attempt++) {
    const result = await run();
    if (result.ok) return result;
    await wait(2 ** attempt * 100);
  }
  throw new Error("The request failed after every attempt.");
}
`;

const chats: Chat[] = [
  {
    id: "retry-helper",
    workspace: "acme",
    title: "Retry helper with backoff",
    when: "Today",
    turns: [
      { from: "user", text: "Write a retry helper that waits longer before each attempt." },
      {
        from: "assistant",
        tool: "write_file",
        text: "I wrote **retry.ts**. It stops after three attempts and doubles the wait each time. Open the artifact to read or copy it.",
      },
    ],
    artifact: {
      row: {
        id: "retry",
        title: "retry.ts",
        kind: "code",
        versions: [
          { version: 1, note: "First draft" },
          { version: 2, note: "Waits between attempts" },
        ],
      },
      language: "ts",
      code: { 1: firstRetry, 2: retry },
    },
  },
  {
    id: "release-notes",
    workspace: "acme",
    title: "Release notes for 2.4",
    when: "Today",
    turns: [
      { from: "user", text: "Summarize what changed in 2.4 for the release notes." },
      {
        from: "assistant",
        text: "- Uploads stop retrying after three attempts.\n- The sidebar keeps focus when it collapses.\n- Toasts are announced to screen readers.",
      },
    ],
  },
  {
    id: "offsite-agenda",
    workspace: "acme",
    title: "Offsite agenda ideas",
    when: "Earlier",
    turns: [
      { from: "user", text: "Suggest three sessions for a one-day team offsite." },
      {
        from: "assistant",
        text: "1. A roadmap review.\n2. A bug bash on the upload flow.\n3. An hour of open demos.",
      },
    ],
  },
  {
    id: "bread",
    workspace: "personal",
    title: "Bread that rises overnight",
    when: "Today",
    turns: [
      { from: "user", text: "How do I make bread that rises overnight?" },
      {
        from: "assistant",
        text: "Use a quarter of the usual yeast and leave the dough in the fridge for 12 hours. Bake it cold from the fridge.",
      },
    ],
  },
];

const groups = ["Today", "Earlier"] as const;

interface Place {
  chat: string;
  artifact: boolean;
}

const fresh = "new";

const home: Place = { chat: fresh, artifact: false };

const border = "1px solid var(--culmen-color-border-default)";

function Answer(props: { text: string }) {
  const [rating, setRating] = createSignal<MessageRating>(null);
  return (
    <>
      <Message author="Assistant">
        <Markdown>{props.text}</Markdown>
      </Message>
      <MessageActions
        aria-label="Actions for this answer"
        copyText={props.text}
        liked={rating() === "like"}
        disliked={rating() === "dislike"}
        onRetry={() => {}}
        onFeedback={setRating}
      />
    </>
  );
}

function Assistant(props: { initial?: Partial<Place> }) {
  const source = { source: hashUrl };
  const initial = untrack(() => ({ ...home, ...props.initial }));
  const [workspaceParam] = createUrlState("workspace", urlText("acme"), source);
  const [chatParam, setChat] = createUrlState("chat", urlText(initial.chat), source);
  const [panel, setPanel] = createUrlState(
    "panel",
    urlText(initial.artifact ? "artifact" : null),
    source,
  );
  const [everyChat, setHistory] = createSignal(chats);
  const [help, setHelp] = createSignal(false);
  const [palette, setPalette] = createSignal(false);
  const freshHint = useShortcutHint("mod+shift+o");
  let composer: HTMLDivElement | undefined;

  const place = (): Place => ({ chat: chatParam() ?? fresh, artifact: panel() === "artifact" });

  const go = (next: Partial<Place>) => {
    if (next.chat !== undefined) setChat(next.chat);
    if (next.artifact !== undefined) setPanel(next.artifact ? "artifact" : null);
  };

  const workspace = (): Workspace =>
    workspaces.find((entry) => entry.value === workspaceParam())?.value ?? "acme";
  const saved = createMemo(() => everyChat().filter((entry) => entry.workspace === workspace()));
  const openWorkspace = (next: string) =>
    hashUrl.write(hashLink({ workspace: next, chat: fresh }).slice(1), "push");
  const link = (chat: string) => hashLink({ workspace: workspace(), chat, panel: panel() });

  onCleanup(clearHash);

  const chatId = createMemo(() => place().chat);
  const chat = createMemo(() => saved().find((entry) => entry.id === chatId()));
  const artifact = () => (place().artifact ? chat()?.artifact : undefined);
  const working = () => chat()?.turns.at(-1)?.from === "user";
  const promptField = () =>
    composer?.querySelector<HTMLElement>(".culmen-prompt-editor__field") ?? undefined;
  const focusPrompt = () => {
    if (!promptField()?.checkVisibility()) go({ artifact: false });
    flush();
    promptField()?.focus();
  };

  const start = () => {
    go({ chat: fresh, artifact: false });
    focusPrompt();
  };

  const send = (text: string) => {
    const current = chat();
    const turn: Turn = { from: "user", text };
    if (current !== undefined) {
      setHistory((list) =>
        list.map((entry) =>
          entry.id === current.id ? { ...entry, turns: [...entry.turns, turn] } : entry,
        ),
      );
      return;
    }
    const id = `chat-${everyChat().length + 1}`;
    setHistory((list) => [
      { id, workspace: workspace(), title: text, when: "Today", turns: [turn] },
      ...list,
    ]);
    go({ chat: id });
  };

  useShortcut("mod+shift+o", start, { allowInInput: true, description: "Start a new chat" });
  useShortcut("mod+.", () => go({ artifact: !place().artifact }), {
    allowInInput: true,
    when: () => chat()?.artifact !== undefined,
    description: "Show or hide the artifact",
  });
  useShortcut("/", focusPrompt, { when: listClosed, description: "Write a message" });
  useShortcut("?", () => setHelp(true), {
    when: listClosed,
    description: "Show keyboard shortcuts",
  });

  return (
    <AppShell.Root>
      <Sidebar.Provider
        style={{
          "font-family": "var(--culmen-font-family-text)",
          color: "var(--culmen-color-fg-default)",
        }}
      >
        <Sidebar.Root collapsible="icon">
          <Sidebar.Header>
            <ScopeSwitcher
              size="lg"
              label="Workspace"
              scopes={workspaces}
              value={workspace()}
              onValueChange={openWorkspace}
            />
          </Sidebar.Header>
          <Sidebar.Content>
            <Sidebar.Group>
              <Sidebar.Menu>
                <Sidebar.MenuItem>
                  <Sidebar.MenuLink
                    href={link(fresh)}
                    current={chatId() === fresh}
                    aria-keyshortcuts={freshHint.ariaKeyshortcuts()}
                    icon={<Icon icon="add" decorative />}
                  >
                    New chat
                  </Sidebar.MenuLink>
                </Sidebar.MenuItem>
              </Sidebar.Menu>
            </Sidebar.Group>
            <For each={groups}>
              {(group) => (
                <Show when={saved().some((entry) => entry.when === group)}>
                  <Sidebar.Group label={group}>
                    <Sidebar.Menu>
                      <For each={saved().filter((entry) => entry.when === group)}>
                        {(entry) => (
                          <Sidebar.MenuItem>
                            <Sidebar.MenuLink href={link(entry.id)} current={chatId() === entry.id}>
                              {entry.title}
                            </Sidebar.MenuLink>
                          </Sidebar.MenuItem>
                        )}
                      </For>
                    </Sidebar.Menu>
                  </Sidebar.Group>
                </Show>
              )}
            </For>
          </Sidebar.Content>
          <Sidebar.Rail />
        </Sidebar.Root>
        <Sidebar.Inset
          id="main"
          tabindex="-1"
          style={{
            display: "grid",
            "grid-template-rows": "auto minmax(0, 1fr)",
            "grid-template-columns": "minmax(0, 1fr)",
            "block-size": "100dvh",
          }}
        >
          <header
            style={{
              display: "flex",
              "flex-wrap": "wrap",
              "align-items": "center",
              gap: "0.5rem 0.75rem",
              padding: "0.5rem 1rem",
              "border-block-end": border,
            }}
          >
            <Sidebar.Trigger />
            <h1
              style={{ margin: 0, flex: "1 1 12rem", "font-size": "var(--culmen-font-size-400)" }}
            >
              {chat()?.title ?? "New chat"}
            </h1>
            <Show when={working()}>
              <AgentStatus status="running" />
            </Show>
            <Show when={chat()?.artifact}>
              <ShortcutButton
                startIcon="sidebar-right"
                keys="mod+."
                variant="outline"
                size="sm"
                aria-expanded={place().artifact ? "true" : "false"}
                aria-controls={place().artifact ? "artifact" : undefined}
                onClick={() => go({ artifact: !place().artifact })}
              >
                Artifact
              </ShortcutButton>
            </Show>
            <ShortcutButton
              startIcon="search"
              keys="mod+k"
              variant="outline"
              size="sm"
              onClick={() => setPalette(true)}
            >
              Search chats
            </ShortcutButton>
            <IconButton
              icon="help"
              size="sm"
              aria-label="Keyboard shortcuts"
              aria-keyshortcuts="?"
              onClick={() => setHelp(true)}
            />
          </header>
          <SplitView.Root
            open={artifact() !== undefined}
            style={{ "--culmen-split-view-list-size": "max(50%, 100% - 30rem)" }}
          >
            <SplitView.List>
              <div
                style={{
                  display: "grid",
                  "block-size": "100%",
                  "grid-template-rows": "minmax(0, 1fr) auto",
                  "grid-template-columns": "minmax(0, 48rem)",
                  "justify-content": "center",
                }}
              >
                <div style={{ "min-block-size": 0, padding: "1rem 1.5rem" }}>
                  <Show
                    when={chat()}
                    fallback={
                      <div
                        style={{
                          display: "grid",
                          "place-content": "center",
                          "text-align": "center",
                          "block-size": "100%",
                          gap: "0.5rem",
                        }}
                      >
                        <h2 style={{ margin: 0, "font-size": "var(--culmen-font-size-600)" }}>
                          What are you working on?
                        </h2>
                        <p style={{ margin: 0, color: "var(--culmen-color-fg-muted)" }}>
                          Press <Kbd>/</Kbd> to start writing.
                        </p>
                      </div>
                    }
                  >
                    {(current) => (
                      <Conversation aria-label={current().title}>
                        <For each={current().turns}>
                          {(turn) => (
                            <div style={{ display: "grid", gap: "0.5rem" }}>
                              <Show when={turn.tool}>
                                {(tool) => (
                                  <ToolCall tool={tool()} status="done">
                                    path: src/retry.ts
                                  </ToolCall>
                                )}
                              </Show>
                              <Show
                                when={turn.from === "assistant"}
                                fallback={
                                  <Message from="user" author="You">
                                    {turn.text}
                                  </Message>
                                }
                              >
                                <Answer text={turn.text} />
                              </Show>
                            </div>
                          )}
                        </For>
                      </Conversation>
                    )}
                  </Show>
                </div>
                <div
                  ref={composer}
                  style={{ display: "grid", gap: "0.75rem", padding: "0 1.5rem 1.5rem" }}
                >
                  <Show when={chat() === undefined}>
                    <Suggestions
                      aria-label="Suggested prompts"
                      items={["Draft a release note", "Explain this error", "Plan a migration"]}
                      onSelect={send}
                    />
                  </Show>
                  <PromptEditor
                    aria-label="Message the assistant"
                    aria-keyshortcuts="/"
                    placeholder="Ask anything, @ to mention a file, / for a command"
                    mentions={files}
                    commands={commands}
                    onAttach={() => {}}
                    tools={tools}
                    defaultActiveTools={["web"]}
                    onSubmit={(value) => send(display(value))}
                  />
                </div>
              </div>
            </SplitView.List>
            <Show when={artifact()}>
              {(shown) => (
                <SplitView.Detail id="artifact">
                  <ArtifactPanel
                    items={[shown().row]}
                    onOpenChange={(open) => go({ artifact: open })}
                  >
                    {({ version }) => (
                      <CodeBlock code={shown().code[version!]!} language={shown().language} />
                    )}
                  </ArtifactPanel>
                </SplitView.Detail>
              )}
            </Show>
          </SplitView.Root>
        </Sidebar.Inset>
        <CommandPalette
          shortcut="mod+k"
          open={palette()}
          onOpenChange={setPalette}
          label="Search chats"
          onAction={(value) => (value === fresh ? start() : go({ chat: value, artifact: false }))}
          items={[
            { value: fresh, label: "Start a new chat", shortcut: "mod+shift+o" },
            {
              type: "group",
              label: "Chats",
              items: saved().map((entry) => ({ value: entry.id, label: entry.title })),
            },
          ]}
        />
        <Dialog.Root open={help()} onOpenChange={setHelp}>
          <Dialog.Content size="sm">
            <Dialog.Title>Keyboard shortcuts</Dialog.Title>
            <Dialog.Description>Single keys pause while you type a message.</Dialog.Description>
            <Dialog.Body>
              <Show when={help()}>
                <ShortcutList />
              </Show>
            </Dialog.Body>
            <Dialog.Actions>
              <Dialog.Close>Done</Dialog.Close>
            </Dialog.Actions>
          </Dialog.Content>
        </Dialog.Root>
      </Sidebar.Provider>
    </AppShell.Root>
  );
}

const meta = {
  title: "Blocks/Agent workspace",
  parameters: {
    screenshot: { width: 1280, height: 760 },
    layout: "fullscreen",
    docs: { story: { height: "48rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const AssistantNewChat: Story = { render: () => <Assistant /> };

export const AssistantChatOpen: Story = {
  render: () => <Assistant initial={{ chat: "release-notes" }} />,
};

export const AssistantArtifactOpen: Story = {
  parameters: { phoneHeight: 896 },
  render: () => <Assistant initial={{ chat: "retry-helper", artifact: true }} />,
};
