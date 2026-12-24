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
import { keepEqual } from "@culmen/core";
import { urlText } from "@culmen/core/url-state";
import {
  chats,
  commands,
  display,
  files,
  fresh,
  groups,
  home,
  tools,
  workspaces,
  type Chat,
  type Place,
  type Turn,
  type Workspace,
} from "@culmen/conformance/samples/assistant";
import { clearHash, hashLink, hashUrl } from "@culmen/conformance/samples/hash-url";
import { listClosed } from "@culmen/conformance/samples/list-closed";
import { useShortcut, useShortcutHint } from "@ui-sdk/react/shortcuts";
import { memo, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { flushSync } from "react-dom";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { AgentStatus } from "../agent-status/agent-status.tsx";
import { AppShell } from "../app-shell/index.ts";
import { ArtifactPanel } from "../artifact-panel/artifact-panel.tsx";
import { CodeBlock } from "../code-block/code-block.tsx";
import { CommandPalette } from "../command-palette/command-palette.tsx";
import { Conversation } from "../conversation/conversation.tsx";
import { Dialog } from "../dialog/index.ts";
import { Icon } from "../icon/icon.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { Kbd } from "../kbd/kbd.tsx";
import { Markdown } from "../markdown/markdown.tsx";
import { MessageActions } from "../message-actions/message-actions.tsx";
import type { MessageRating } from "../message-actions/types.ts";
import { Message } from "../message/message.tsx";
import { PromptEditor } from "../prompt-editor/prompt-editor.tsx";
import { ScopeSwitcher } from "../scope-switcher/scope-switcher.tsx";
import { ShortcutList } from "../shortcut-list/shortcut-list.tsx";
import { Sidebar } from "../sidebar/index.ts";
import { SplitView } from "../split-view/index.ts";
import { Suggestions } from "../suggestions/suggestions.tsx";
import { ToolCall } from "../tool-call/tool-call.tsx";
import { createHashStore } from "./hash-store.ts";
import { cached, useScreen } from "./screen-store.ts";
import { ShortcutButton } from "./shortcut-button.tsx";

const border = "1px solid var(--culmen-color-border-default)";

const paneSizes = {
  "--culmen-split-view-list-size": "max(50%, 100% - 30rem)",
} as CSSProperties;

type ChatEntry = Pick<Chat, "id" | "title" | "when">;

const openWorkspace = (next: string) =>
  hashUrl.write(hashLink({ workspace: next, chat: fresh }).slice(1), "push");

const createAssistant = (initial: Partial<Place>) => {
  const first = { ...home, ...initial };
  const store = createHashStore({ history: chats, help: false, palette: false });
  const { get, set } = store;
  const workspaceParam = store.param("workspace", urlText("acme"));
  const chatParam = store.param("chat", urlText(first.chat));
  const panel = store.param("panel", urlText(first.artifact ? "artifact" : null));

  const workspace = (): Workspace =>
    workspaces.find((entry) => entry.value === workspaceParam.read())?.value ?? "acme";
  const chatId = () => chatParam.read() ?? fresh;
  const isArtifactOpen = () => panel.read() === "artifact";

  const savedIn = cached((history: readonly Chat[], owner: Workspace) =>
    history.filter((entry) => entry.workspace === owner),
  );
  const saved = () => savedIn(get().history, workspace());
  const chat = () => saved().find((entry) => entry.id === chatId());

  let entries: readonly ChatEntry[] = [];
  const entriesOf = cached((list: readonly Chat[]) => {
    entries = keepEqual(
      entries,
      list.map(({ id, title, when }) => ({ id, title, when })),
    );
    return entries;
  });

  const go = (next: Partial<Place>) => {
    if (next.chat !== undefined) chatParam.write(next.chat);
    if (next.artifact !== undefined) panel.write(next.artifact ? "artifact" : null);
  };

  return {
    ...store,
    workspace,
    chatId,
    chat,
    go,
    isArtifactOpen,
    entries: () => entriesOf(saved()),
    artifact: () => (isArtifactOpen() ? chat()?.artifact : undefined),
    openPanel: () => panel.read(),
    toggleArtifact: () => go({ artifact: !isArtifactOpen() }),
    send: (text: string) => {
      const { history } = get();
      const current = chat();
      const turn: Turn = { from: "user", text };
      if (current) {
        set({
          history: history.map((entry) =>
            entry.id === current.id ? { ...entry, turns: [...entry.turns, turn] } : entry,
          ),
        });
        return;
      }
      const id = `chat-${history.length + 1}`;
      set({
        history: [
          { id, workspace: workspace(), title: text, when: "Today", turns: [turn] },
          ...history,
        ],
      });
      go({ chat: id });
    },
  };
};

interface AssistantPart {
  assistant: ReturnType<typeof createAssistant>;
}

interface AssistantShortcutsProps extends AssistantPart {
  start: () => void;
  focusPrompt: () => void;
}

function AssistantShortcuts({ assistant, start, focusPrompt }: AssistantShortcutsProps) {
  useShortcut("mod+shift+o", start, { allowInInput: true, description: "Start a new chat" });
  useShortcut("mod+.", assistant.toggleArtifact, {
    allowInInput: true,
    when: () => assistant.chat()?.artifact !== undefined,
    description: "Show or hide the artifact",
  });
  useShortcut("/", focusPrompt, { when: listClosed, description: "Write a message" });
  useShortcut("?", () => assistant.set({ help: true }), {
    when: listClosed,
    description: "Show keyboard shortcuts",
  });
  return null;
}

function WorkspaceSwitcher({ assistant }: AssistantPart) {
  const workspace = useScreen(assistant, assistant.workspace);
  return (
    <ScopeSwitcher
      size="lg"
      label="Workspace"
      scopes={workspaces}
      value={workspace}
      onValueChange={openWorkspace}
    />
  );
}

const useChatLink = (assistant: AssistantPart["assistant"], chat: string) => {
  const workspace = useScreen(assistant, assistant.workspace);
  const panel = useScreen(assistant, assistant.openPanel);
  const isCurrent = useScreen(assistant, () => assistant.chatId() === chat);
  return { href: hashLink({ workspace, chat, panel }), current: isCurrent };
};

function NewChatLink({ assistant }: AssistantPart) {
  const link = useChatLink(assistant, fresh);
  const hint = useShortcutHint("mod+shift+o");
  return (
    <Sidebar.MenuLink
      {...link}
      aria-keyshortcuts={hint.ariaKeyshortcuts}
      icon={<Icon icon="add" decorative />}
    >
      New chat
    </Sidebar.MenuLink>
  );
}

const ChatLink = memo(function ChatLink({
  assistant,
  id,
  title,
}: AssistantPart & { id: string; title: string }) {
  const link = useChatLink(assistant, id);
  return (
    <Sidebar.MenuItem>
      <Sidebar.MenuLink {...link}>{title}</Sidebar.MenuLink>
    </Sidebar.MenuItem>
  );
});

function ChatHistory({ assistant }: AssistantPart) {
  const entries = useScreen(assistant, assistant.entries);
  return (
    <>
      {groups
        .filter((group) => entries.some(({ when }) => when === group))
        .map((group) => (
          <Sidebar.Group key={group} label={group}>
            <Sidebar.Menu>
              {entries
                .filter(({ when }) => when === group)
                .map(({ id, title }) => (
                  <ChatLink key={id} assistant={assistant} id={id} title={title} />
                ))}
            </Sidebar.Menu>
          </Sidebar.Group>
        ))}
    </>
  );
}

function ChatTitle({ assistant }: AssistantPart) {
  const title = useScreen(assistant, () => assistant.chat()?.title);
  return (
    <h1 style={{ margin: 0, flex: "1 1 12rem", fontSize: "var(--culmen-font-size-400)" }}>
      {title ?? "New chat"}
    </h1>
  );
}

function WorkingStatus({ assistant }: AssistantPart) {
  const isWorking = useScreen(assistant, () => assistant.chat()?.turns.at(-1)?.from === "user");
  return isWorking && <AgentStatus status="running" />;
}

function ArtifactButton({ assistant }: AssistantPart) {
  const hasArtifact = useScreen(assistant, () => assistant.chat()?.artifact !== undefined);
  const isOpen = useScreen(assistant, assistant.isArtifactOpen);
  if (!hasArtifact) return null;
  return (
    <ShortcutButton
      startIcon="sidebar-right"
      keys="mod+."
      variant="outline"
      size="sm"
      aria-expanded={isOpen}
      aria-controls={isOpen ? "artifact" : undefined}
      onClick={assistant.toggleArtifact}
    >
      Artifact
    </ShortcutButton>
  );
}

function Answer({ text }: { text: string }) {
  const [rating, setRating] = useState<MessageRating>(null);
  return (
    <>
      <Message author="Assistant">
        <Markdown>{text}</Markdown>
      </Message>
      <MessageActions
        aria-label="Actions for this answer"
        copyText={text}
        liked={rating === "like"}
        disliked={rating === "dislike"}
        onRetry={() => {}}
        onFeedback={setRating}
      />
    </>
  );
}

const ChatTurn = memo(function ChatTurn({ from, text, tool }: Turn) {
  return (
    <div style={{ display: "grid", gap: "0.5rem" }}>
      {tool && (
        <ToolCall tool={tool} status="done">
          path: src/retry.ts
        </ToolCall>
      )}
      {from === "assistant" ? (
        <Answer text={text} />
      ) : (
        <Message from="user" author="You">
          {text}
        </Message>
      )}
    </div>
  );
});

function NothingAsked() {
  return (
    <div
      style={{
        display: "grid",
        placeContent: "center",
        textAlign: "center",
        blockSize: "100%",
        gap: "0.5rem",
      }}
    >
      <h2 style={{ margin: 0, fontSize: "var(--culmen-font-size-600)" }}>
        What are you working on?
      </h2>
      <p style={{ margin: 0, color: "var(--culmen-color-fg-muted)" }}>
        Press <Kbd>/</Kbd> to start writing.
      </p>
    </div>
  );
}

function OpenChat({ assistant }: AssistantPart) {
  const chat = useScreen(assistant, assistant.chat);
  if (!chat) return <NothingAsked />;
  return (
    <Conversation aria-label={chat.title}>
      {chat.turns.map((turn, index) => (
        <ChatTurn key={`${chat.id}-${index}`} {...turn} />
      ))}
    </Conversation>
  );
}

function FirstPrompts({ assistant }: AssistantPart) {
  const isNew = useScreen(assistant, () => assistant.chat() === undefined);
  if (!isNew) return null;
  return (
    <Suggestions
      aria-label="Suggested prompts"
      items={["Draft a release note", "Explain this error", "Plan a migration"]}
      onSelect={assistant.send}
    />
  );
}

function Panes({ assistant, children }: AssistantPart & { children: ReactNode }) {
  const isOpen = useScreen(assistant, () => assistant.artifact() !== undefined);
  return (
    <SplitView.Root open={isOpen} style={paneSizes}>
      {children}
    </SplitView.Root>
  );
}

function ArtifactPane({ assistant }: AssistantPart) {
  const artifact = useScreen(assistant, assistant.artifact);
  if (!artifact) return null;
  const { row, code, language } = artifact;
  return (
    <SplitView.Detail id="artifact">
      <ArtifactPanel items={[row]} onOpenChange={(open) => assistant.go({ artifact: open })}>
        {({ version }) => <CodeBlock code={code[version!]!} language={language} />}
      </ArtifactPanel>
    </SplitView.Detail>
  );
}

interface ChatSearchProps extends AssistantPart {
  start: () => void;
  findPrompt: () => HTMLElement | null | undefined;
}

function ChatSearch({ assistant, start, findPrompt }: ChatSearchProps) {
  const startsChat = useRef(false);
  const entries = useScreen(assistant, assistant.entries);
  const isOpen = useScreen(assistant, () => assistant.get().palette);
  return (
    <CommandPalette
      shortcut="mod+k"
      open={isOpen}
      onOpenChange={(palette) => assistant.set({ palette })}
      label="Search chats"
      onAction={(value) => {
        startsChat.current = value === fresh;
        if (startsChat.current) start();
        else assistant.go({ chat: value, artifact: false });
      }}
      finalFocus={() => {
        const next = startsChat.current ? findPrompt() : undefined;
        startsChat.current = false;
        return next;
      }}
      items={[
        { value: fresh, label: "Start a new chat", shortcut: "mod+shift+o" },
        {
          type: "group",
          label: "Chats",
          items: entries.map(({ id, title }) => ({ value: id, label: title })),
        },
      ]}
    />
  );
}

function Help({ assistant }: AssistantPart) {
  const isOpen = useScreen(assistant, () => assistant.get().help);
  return (
    <Dialog.Root open={isOpen} onOpenChange={(help) => assistant.set({ help })}>
      <Dialog.Content size="sm">
        <Dialog.Title>Keyboard shortcuts</Dialog.Title>
        <Dialog.Description>Single keys pause while you type a message.</Dialog.Description>
        <Dialog.Body>{isOpen && <ShortcutList />}</Dialog.Body>
        <Dialog.Actions>
          <Dialog.Close>Done</Dialog.Close>
        </Dialog.Actions>
      </Dialog.Content>
    </Dialog.Root>
  );
}

const promptField = (composer: HTMLElement | null) =>
  composer?.querySelector<HTMLElement>(".culmen-prompt-editor__field");

function Assistant({ initial = {} }: { initial?: Partial<Place> }) {
  const [assistant] = useState(() => createAssistant(initial));
  const composer = useRef<HTMLDivElement>(null);
  useEffect(() => clearHash, []);

  const focusPrompt = () => {
    if (!promptField(composer.current)?.checkVisibility())
      flushSync(() => assistant.go({ artifact: false }));
    promptField(composer.current)?.focus();
  };

  const start = () => {
    flushSync(() => assistant.go({ chat: fresh, artifact: false }));
    focusPrompt();
  };

  return (
    <AppShell.Root>
      <AssistantShortcuts assistant={assistant} start={start} focusPrompt={focusPrompt} />
      <Sidebar.Provider
        style={{
          fontFamily: "var(--culmen-font-family-text)",
          color: "var(--culmen-color-fg-default)",
        }}
      >
        <Sidebar.Root collapsible="icon">
          <Sidebar.Header>
            <WorkspaceSwitcher assistant={assistant} />
          </Sidebar.Header>
          <Sidebar.Content>
            <Sidebar.Group>
              <Sidebar.Menu>
                <Sidebar.MenuItem>
                  <NewChatLink assistant={assistant} />
                </Sidebar.MenuItem>
              </Sidebar.Menu>
            </Sidebar.Group>
            <ChatHistory assistant={assistant} />
          </Sidebar.Content>
          <Sidebar.Rail />
        </Sidebar.Root>
        <Sidebar.Inset
          id="main"
          tabIndex={-1}
          style={{
            display: "grid",
            gridTemplateRows: "auto minmax(0, 1fr)",
            gridTemplateColumns: "minmax(0, 1fr)",
            blockSize: "100dvh",
          }}
        >
          <header
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: "0.5rem 0.75rem",
              padding: "0.5rem 1rem",
              borderBlockEnd: border,
            }}
          >
            <Sidebar.Trigger />
            <ChatTitle assistant={assistant} />
            <WorkingStatus assistant={assistant} />
            <ArtifactButton assistant={assistant} />
            <ShortcutButton
              startIcon="search"
              keys="mod+k"
              variant="outline"
              size="sm"
              onClick={() => assistant.set({ palette: true })}
            >
              Search chats
            </ShortcutButton>
            <IconButton
              icon="help"
              size="sm"
              aria-label="Keyboard shortcuts"
              aria-keyshortcuts="?"
              onClick={() => assistant.set({ help: true })}
            />
          </header>
          <Panes assistant={assistant}>
            <SplitView.List>
              <div
                style={{
                  display: "grid",
                  blockSize: "100%",
                  gridTemplateRows: "minmax(0, 1fr) auto",
                  gridTemplateColumns: "minmax(0, 48rem)",
                  justifyContent: "center",
                }}
              >
                <div style={{ minBlockSize: 0, padding: "1rem 1.5rem" }}>
                  <OpenChat assistant={assistant} />
                </div>
                <div
                  ref={composer}
                  style={{ display: "grid", gap: "0.75rem", padding: "0 1.5rem 1.5rem" }}
                >
                  <FirstPrompts assistant={assistant} />
                  <PromptEditor
                    aria-label="Message the assistant"
                    aria-keyshortcuts="/"
                    placeholder="Ask anything, @ to mention a file, / for a command"
                    mentions={files}
                    commands={commands}
                    onAttach={() => {}}
                    tools={tools}
                    defaultActiveTools={["web"]}
                    onSubmit={(value) => assistant.send(display(value))}
                  />
                </div>
              </div>
            </SplitView.List>
            <ArtifactPane assistant={assistant} />
          </Panes>
        </Sidebar.Inset>
        <ChatSearch
          assistant={assistant}
          start={start}
          findPrompt={() => promptField(composer.current)}
        />
        <Help assistant={assistant} />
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
