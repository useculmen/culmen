import "@culmen/css/agent-status.css";
import "@culmen/css/button.css";
import "@culmen/css/code-block.css";
import "@culmen/css/command-palette.css";
import "@culmen/css/conversation.css";
import "@culmen/css/dialog.css";
import "@culmen/css/drawer.css";
import "@culmen/css/kbd.css";
import "@culmen/css/markdown.css";
import "@culmen/css/message.css";
import "@culmen/css/prompt-input.css";
import "@culmen/css/sidebar.css";
import "@culmen/css/suggestions.css";
import "@culmen/css/tool-call.css";
import "@culmen/css/tooltip.css";
import { shortcuts, useShortcut, useShortcutHint } from "@ui-sdk/solid/shortcuts";
import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { AgentStatus } from "../agent-status/agent-status.tsx";
import { Button } from "../button/button.tsx";
import { CodeBlock } from "../code-block/code-block.tsx";
import { CommandPalette } from "../command-palette/command-palette.tsx";
import { Conversation } from "../conversation/conversation.tsx";
import { Dialog } from "../dialog/dialog.tsx";
import { Kbd } from "../kbd/kbd.tsx";
import { Markdown } from "../markdown/markdown.tsx";
import { Message } from "../message/message.tsx";
import { PromptInput } from "../prompt-input/prompt-input.tsx";
import { Sidebar } from "../sidebar/sidebar.tsx";
import { Suggestions } from "../suggestions/suggestions.tsx";
import { ToolCall } from "../tool-call/tool-call.tsx";

interface Turn {
  from: "user" | "assistant";
  text: string;
  tool?: string;
}

interface Chat {
  id: string;
  title: string;
  when: "Today" | "Earlier";
  turns: Turn[];
  artifact?: { title: string; language: string; code: string };
}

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
    artifact: { title: "retry.ts", language: "ts", code: retry },
  },
  {
    id: "release-notes",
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
];

const groups = ["Today", "Earlier"] as const;

interface Place {
  chat: string;
  artifact: boolean;
}

const fresh = "new";

const home: Place = { chat: fresh, artifact: false };

const encode = (place: Place) => {
  const params = new URLSearchParams({ chat: place.chat });
  if (place.artifact) params.set("panel", "artifact");
  return `#${params}`;
};

const decode = (hash: string, fallback: Place): Place => {
  const params = new URLSearchParams(hash.slice(1));
  const chat = params.get("chat");
  return chat === null ? fallback : { chat, artifact: params.get("panel") === "artifact" };
};

const border = "1px solid var(--culmen-color-border-default)";

const describedShortcuts = () =>
  shortcuts.list().filter((shortcut) => shortcut.description !== undefined);

function Assistant(props: { initial?: Partial<Place> }) {
  const fallback = () => ({ ...home, ...props.initial });
  const [place, setPlace] = createSignal(() => decode(location.hash, fallback()));
  const [saved, setHistory] = createSignal(chats);
  const [help, setHelp] = createSignal(false);
  const [palette, setPalette] = createSignal(false);
  const paletteHint = useShortcutHint("mod+k");
  const freshHint = useShortcutHint("mod+shift+o");
  const panelHint = useShortcutHint("mod+.");
  let composer: HTMLDivElement | undefined;

  const go = (next: Partial<Place>) => {
    const target = { ...place(), ...next };
    history.replaceState(null, "", encode(target));
    setPlace(target);
  };

  const sync = () => setPlace(decode(location.hash, fallback()));

  onSettled(() => {
    addEventListener("hashchange", sync);
    return () => {
      removeEventListener("hashchange", sync);
      history.replaceState(null, "", location.pathname + location.search);
    };
  });

  const chatId = createMemo(() => place().chat);
  const chat = createMemo(() => saved().find((entry) => entry.id === chatId()));
  const artifact = () => (place().artifact ? chat()?.artifact : undefined);
  const focusPrompt = () => composer?.querySelector("textarea")?.focus();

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
    const id = `chat-${saved().length + 1}`;
    setHistory((list) => [{ id, title: text, when: "Today", turns: [turn] }, ...list]);
    go({ chat: id });
  };

  useShortcut("mod+shift+o", start, { allowInInput: true, description: "Start a new chat" });
  useShortcut("mod+.", () => go({ artifact: !place().artifact }), {
    allowInInput: true,
    when: () => chat()?.artifact !== undefined,
    description: "Show or hide the artifact",
  });
  useShortcut("/", focusPrompt, { description: "Write a message" });
  useShortcut("?", () => setHelp(true), { description: "Show keyboard shortcuts" });

  return (
    <Sidebar.Provider
      style={{
        "--culmen-sidebar-height": "45.5rem",
        "inline-size": "78rem",
        "font-family": "var(--culmen-font-family-text)",
        color: "var(--culmen-color-fg-default)",
      }}
    >
      <Sidebar.Root collapsible="icon">
        <Sidebar.Header>
          <strong style={{ padding: "0.25rem 0.5rem" }}>Assistant</strong>
        </Sidebar.Header>
        <Sidebar.Content>
          <Sidebar.Group>
            <Sidebar.Menu>
              <Sidebar.MenuItem>
                <Sidebar.MenuLink
                  href={encode(home)}
                  current={chatId() === fresh}
                  aria-keyshortcuts={freshHint.ariaKeyshortcuts()}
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
                          <Sidebar.MenuLink
                            href={encode({ chat: entry.id, artifact: false })}
                            current={chatId() === entry.id}
                          >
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
          "block-size": "45.5rem",
        }}
      >
        <header
          style={{
            display: "flex",
            "align-items": "center",
            gap: "0.75rem",
            padding: "0.5rem 1rem",
            "border-block-end": border,
          }}
        >
          <Sidebar.Trigger />
          <h1 style={{ margin: 0, flex: 1, "font-size": "var(--culmen-font-size-400)" }}>
            {chat()?.title ?? "New chat"}
          </h1>
          <Show when={chat()}>
            <AgentStatus state="done" />
          </Show>
          <Show when={chat()?.artifact}>
            <Button
              variant="outline"
              size="sm"
              aria-expanded={place().artifact ? "true" : "false"}
              aria-controls={place().artifact ? "artifact" : undefined}
              aria-keyshortcuts={panelHint.ariaKeyshortcuts()}
              onClick={() => go({ artifact: !place().artifact })}
            >
              Artifact <Kbd>{panelHint.text()}</Kbd>
            </Button>
          </Show>
          <Button variant="outline" size="sm" onClick={() => setPalette(true)}>
            Search chats <Kbd>{paletteHint.text()}</Kbd>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            aria-label="Keyboard shortcuts"
            aria-keyshortcuts="?"
            onClick={() => setHelp(true)}
          >
            ?
          </Button>
        </header>
        <div
          style={{
            display: "grid",
            "grid-template-columns": artifact() ? "minmax(0, 1fr) 30rem" : "minmax(0, 1fr)",
            "min-block-size": 0,
          }}
        >
          <div
            style={{
              display: "grid",
              "grid-template-rows": "minmax(0, 1fr) auto",
              "min-block-size": 0,
              "max-inline-size": "48rem",
              "inline-size": "100%",
              "justify-self": "center",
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
                              <ToolCall tool={tool()} state="succeeded">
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
                            <Message author="Assistant">
                              <Markdown>{turn.text}</Markdown>
                            </Message>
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
              <PromptInput
                aria-label="Message the assistant"
                aria-keyshortcuts="/"
                placeholder="Ask anything"
                onSubmit={send}
              />
            </div>
          </div>
          <Show when={artifact()}>
            {(shown) => (
              <aside
                id="artifact"
                aria-labelledby="artifact-title"
                style={{
                  display: "grid",
                  "align-content": "start",
                  "grid-template-columns": "minmax(0, 1fr)",
                  gap: "0.75rem",
                  padding: "1rem",
                  overflow: "auto",
                  "border-inline-start": border,
                }}
              >
                <header style={{ display: "flex", "align-items": "center", gap: "0.5rem" }}>
                  <h2
                    id="artifact-title"
                    style={{ margin: 0, flex: 1, "font-size": "var(--culmen-font-size-400)" }}
                  >
                    {shown().title}
                  </h2>
                  <Button variant="ghost" size="sm" onClick={() => go({ artifact: false })}>
                    Close
                  </Button>
                </header>
                <CodeBlock code={shown().code} language={shown().language} />
              </aside>
            )}
          </Show>
        </div>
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
          <dl
            style={{
              display: "grid",
              "grid-template-columns": "1fr auto",
              gap: "0.5rem 1rem",
              margin: 0,
            }}
          >
            <Show when={help()}>
              <For each={describedShortcuts()}>
                {(shortcut) => (
                  <>
                    <dt>{shortcut.description}</dt>
                    <dd style={{ margin: 0 }}>
                      <Kbd>{shortcut.hint}</Kbd>
                    </dd>
                  </>
                )}
              </For>
            </Show>
          </dl>
          <Dialog.Actions>
            <Dialog.Close>Done</Dialog.Close>
          </Dialog.Actions>
        </Dialog.Content>
      </Dialog.Root>
    </Sidebar.Provider>
  );
}

const meta = {
  title: "Blocks/AI workspace",
  parameters: { screenshot: { width: 1280, height: 760 }, layout: "fullscreen" },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const AssistantNewChat: Story = { render: () => <Assistant /> };

export const AssistantChatOpen: Story = {
  render: () => <Assistant initial={{ chat: "release-notes" }} />,
};

export const AssistantArtifactOpen: Story = {
  render: () => <Assistant initial={{ chat: "retry-helper", artifact: true }} />,
};
