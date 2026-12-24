import "@culmen/css/conversation.css";
import "@culmen/css/highlight.css";
import "@culmen/css/icon.css";
import "@culmen/css/markdown.css";
import "@culmen/css/message.css";
import "@culmen/css/message-actions.css";
import "@culmen/css/model-picker.css";
import "@culmen/css/prompt-editor.css";
import "@culmen/css/response-compare.css";
import "@culmen/css/scope-switcher.css";
import "@culmen/css/sidebar.css";
import "@culmen/css/visually-hidden.css";
import "@culmen/css/input-group.css";
import {
  answers,
  first,
  folders,
  idsOf,
  labels,
  models,
  workspaces,
  type Folder,
  type Turn,
} from "@culmen/conformance/samples/multi-model-chat";
import { replaySteps } from "@culmen/conformance/samples/replay-steps";
import { findMatches, type QueuedPrompt } from "@culmen/core";
import { archiveIcon, editIcon } from "@culmen/icons";
import { memo, useEffect, useState, type CSSProperties } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Conversation } from "../conversation/conversation.tsx";
import { Highlight } from "../highlight/highlight.tsx";
import { Icon } from "../icon/icon.tsx";
import { InputGroup } from "../input-group/input-group.tsx";
import { Markdown } from "../markdown/markdown.tsx";
import { MessageActions } from "../message-actions/message-actions.tsx";
import { Message } from "../message/message.tsx";
import { ModelPicker } from "../model-picker/model-picker.tsx";
import { PromptEditor } from "../prompt-editor/prompt-editor.tsx";
import { ResponseCompare } from "../response-compare/response-compare.tsx";
import { ScopeSwitcher } from "../scope-switcher/scope-switcher.tsx";
import { Sidebar, SidebarSections } from "../sidebar/index.ts";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";
import { createScreenStore, keepingItems, useScreen } from "./screen-store.ts";

const column = {
  boxSizing: "border-box",
  inlineSize: "100%",
  maxInlineSize: "60rem",
  minBlockSize: 0,
  marginInline: "auto",
} as const;

const fullWidth = { "--culmen-conversation-max": "100%" } as CSSProperties;

const chatsMatching = ({ chats }: Folder, query: string) =>
  query ? chats.filter(({ title }) => findMatches(title, query).length > 0) : chats;

const createChatList = (openChat: string | null) => {
  const store = createScreenStore({
    workspace: "acme",
    query: "",
    order: idsOf("acme") as readonly string[],
    current: openChat,
  });
  const { get, set } = store;
  const query = () => get().query.trim();
  const keepFolders = keepingItems<Folder>();
  return {
    ...store,
    query,
    folders: () =>
      keepFolders(
        get().order.flatMap((id) => {
          const folder = folders[get().workspace]!.find((candidate) => candidate.id === id);
          return folder && chatsMatching(folder, query()).length > 0 ? [folder] : [];
        }),
      ),
    openWorkspace: (workspace: string) =>
      set({ workspace, query: "", order: idsOf(workspace), current: null }),
  };
};

interface ListPart {
  list: ReturnType<typeof createChatList>;
}

function WorkspaceSwitcher({ list }: ListPart) {
  const workspace = useScreen(list, () => list.get().workspace);
  return (
    <ScopeSwitcher
      size="lg"
      label="Workspace"
      scopes={workspaces}
      value={workspace}
      onValueChange={list.openWorkspace}
    />
  );
}

function SearchField({ list }: ListPart) {
  const query = useScreen(list, () => list.get().query);
  return (
    <InputGroup
      label={<VisuallyHidden>Search chats</VisuallyHidden>}
      placeholder="Search chats"
      type="search"
      name="query"
      size="sm"
      start={<Icon icon="search" decorative />}
      value={query}
      onValueChange={(next) => list.set({ query: next })}
    />
  );
}

interface ChatRowProps extends ListPart {
  id: string;
  title: string;
  unread: boolean;
  query: string;
}

const ChatRow = memo(function ChatRow({ list, id, title, unread, query }: ChatRowProps) {
  const isCurrent = useScreen(list, () => list.get().current === id);
  return (
    <Sidebar.MenuItem>
      <Sidebar.MenuLink
        href="#"
        current={isCurrent}
        unread={unread}
        onClick={(event) => {
          event.preventDefault();
          list.set({ current: id });
        }}
      >
        <Highlight text={title} query={query} />
      </Sidebar.MenuLink>
      <Sidebar.ItemActions>
        <Sidebar.ItemMenu
          aria-label={`Actions for ${title}`}
          items={[
            { id: "rename", label: "Rename", icon: editIcon, onSelect: () => {} },
            { id: "archive", label: "Archive", icon: archiveIcon, onSelect: () => {} },
          ]}
        />
      </Sidebar.ItemActions>
    </Sidebar.MenuItem>
  );
});

function FolderChats({ list, folder }: ListPart & { folder: Folder }) {
  const query = useScreen(list, list.query);
  return (
    <Sidebar.Menu>
      {chatsMatching(folder, query).map(({ id, title, unread = false }) => (
        <ChatRow key={id} list={list} id={id} title={title} unread={unread} query={query} />
      ))}
    </Sidebar.Menu>
  );
}

function FolderList({ list }: ListPart) {
  const shown = useScreen(list, list.folders);
  return (
    <>
      {shown.length === 0 && (
        <p
          role="status"
          style={{ margin: 0, padding: "0.5rem", color: "var(--culmen-color-fg-muted)" }}
        >
          No chat matches
        </p>
      )}
      <SidebarSections sections={shown} onOrderChange={(order) => list.set({ order })}>
        {(folder) => (
          <Sidebar.Group label={folder.label} collapsible>
            <FolderChats list={list} folder={folder} />
          </Sidebar.Group>
        )}
      </SidebarSections>
    </>
  );
}

function ChatList({ list }: ListPart) {
  return (
    <Sidebar.Root aria-label="Chats">
      <Sidebar.Header>
        <WorkspaceSwitcher list={list} />
        <Sidebar.Menu>
          <Sidebar.MenuItem>
            <Sidebar.MenuButton icon={<Icon icon="edit" decorative />}>New chat</Sidebar.MenuButton>
          </Sidebar.MenuItem>
        </Sidebar.Menu>
        <SearchField list={list} />
      </Sidebar.Header>
      <Sidebar.Content>
        <FolderList list={list} />
      </Sidebar.Content>
    </Sidebar.Root>
  );
}

const createResponse = (full: string, delay: number, onDone: () => void) => {
  const store = createScreenStore({ text: full, isStreaming: false });
  let timer: ReturnType<typeof setInterval> | undefined;
  const stop = () => {
    clearInterval(timer);
    store.set({ isStreaming: false });
  };
  return {
    ...store,
    stop,
    start: () => {
      clearInterval(timer);
      const { steps, every } = replaySteps(full, delay);
      let step = 0;
      store.set({ text: "", isStreaming: true });
      timer = setInterval(() => {
        step += 1;
        store.set({ text: steps.slice(0, step).join("") });
        if (step < steps.length) return;
        stop();
        onDone();
      }, every);
    },
  };
};

const createChat = (turns: readonly Turn[]) => {
  const store = createScreenStore({
    turns,
    chosen: ["swift", "deep"],
    queue: [] as readonly QueuedPrompt[],
    isStreaming: false,
  });
  const { get, set } = store;
  let queued = 0;

  const ask = (question: string) => {
    const { turns: earlier, chosen } = get();
    const turn = { id: `turn-${earlier.length}`, question, models: chosen, round: 1, used: null };
    set({ turns: [...earlier, turn], isStreaming: true });
    for (const model of chosen) responses.get(model)!.start();
  };

  const finish = () => {
    if ([...responses.values()].some((response) => response.get().isStreaming)) return;
    const [waiting, ...queue] = get().queue;
    set({ isStreaming: false });
    if (!waiting) return;
    set({ queue });
    ask(waiting.text);
  };

  const responses = new Map(
    models.map(({ value }, index) => [
      value,
      createResponse(answers[value]![1]!, 60 + index * 30, finish),
    ]),
  );

  const halt = () => {
    for (const response of responses.values()) response.stop();
  };

  return {
    ...store,
    ask,
    halt,
    responseOf: (model: string) => responses.get(model)!,
    isLive: (turn: string, round: number) => round > 0 && get().turns.at(-1)?.id === turn,
    stop: () => {
      halt();
      finish();
    },
    use: (id: string, used: string | null) =>
      set({ turns: get().turns.map((turn) => (turn.id === id ? { ...turn, used } : turn)) }),
    addToQueue: (text: string) =>
      set({ queue: [...get().queue, { id: `queued-${queued++}`, text }] }),
    removeFromQueue: (id: string) =>
      set({ queue: get().queue.filter((prompt) => prompt.id !== id) }),
  };
};

interface ChatPart {
  chat: ReturnType<typeof createChat>;
}

interface ModelResponseProps extends ChatPart {
  turn: string;
  round: number;
  model: string;
  label: string;
}

const ModelResponse = memo(function ModelResponse({
  chat,
  turn,
  round,
  model,
  label,
}: ModelResponseProps) {
  const response = chat.responseOf(model);
  const isLive = useScreen(chat, () => chat.isLive(turn, round));
  const text = useScreen(response, () => (isLive ? response.get().text : answers[model]![round]!));
  const isStreaming = useScreen(response, () => isLive && response.get().isStreaming);
  return (
    <>
      <Markdown streaming={isStreaming}>{text}</Markdown>
      <MessageActions aria-label={`Actions for the response from ${label}`} copyText={text} />
    </>
  );
});

const ChatTurn = memo(function ChatTurn({ chat, turn }: ChatPart & { turn: Turn }) {
  const { id: turnId, question, round, used } = turn;
  return (
    <>
      <Message from="user" author="You">
        {question}
      </Message>
      <ResponseCompare
        aria-label={`Responses to: ${question}`}
        responses={turn.models.map((id) => ({ id, label: labels.get(id)! }))}
        primary={used}
        onPrimaryChange={(next) => chat.use(turnId, next)}
      >
        {({ id, label }) => (
          <ModelResponse chat={chat} turn={turnId} round={round} model={id} label={label} />
        )}
      </ResponseCompare>
    </>
  );
});

function Turns({ chat }: ChatPart) {
  const turns = useScreen(chat, () => chat.get().turns);
  if (turns.length === 0)
    return (
      <div style={{ display: "grid", placeContent: "center", padding: "1rem" }}>
        <h2 style={{ margin: 0, fontSize: "var(--culmen-font-size-600)" }}>
          What do you want to compare?
        </h2>
      </div>
    );
  return (
    <div style={{ ...column, padding: "0 1rem" }}>
      <Conversation aria-label="Names for the export feature" style={fullWidth}>
        {turns.map((turn) => (
          <ChatTurn key={turn.id} chat={chat} turn={turn} />
        ))}
      </Conversation>
    </div>
  );
}

function ChosenModels({ chat }: ChatPart) {
  const chosen = useScreen(chat, () => chat.get().chosen);
  return (
    <ModelPicker
      multiple
      models={models}
      value={chosen}
      onValueChange={(value, details) => {
        if (value.length === 0) details.cancel();
        else chat.set({ chosen: value });
      }}
    />
  );
}

function Composer({ chat }: ChatPart) {
  const isStreaming = useScreen(chat, () => chat.get().isStreaming);
  const queue = useScreen(chat, () => chat.get().queue);
  return (
    <PromptEditor
      aria-label="Message the chosen models"
      placeholder="Ask every chosen model"
      onAttach={() => {}}
      streaming={isStreaming}
      queue={queue}
      onQueue={(_, text) => chat.addToQueue(text)}
      onRemoveQueued={chat.removeFromQueue}
      onSubmit={(_, text) => chat.ask(text)}
      onStop={chat.stop}
      end={<ChosenModels chat={chat} />}
    />
  );
}

function Chat({ turns }: { turns: readonly Turn[] }) {
  const [chat] = useState(() => createChat(turns));
  useEffect(() => chat.halt, [chat]);
  return (
    <div
      style={{
        display: "grid",
        gridTemplateRows: "auto minmax(0, 1fr) auto",
        gridTemplateColumns: "minmax(0, 1fr)",
        blockSize: "100dvh",
      }}
    >
      <header
        style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.5rem 1rem" }}
      >
        <Sidebar.Trigger />
        <h1 style={{ margin: 0, fontSize: "var(--culmen-font-size-300)" }}>
          {turns.length > 0 ? "Names for the export feature" : "New chat"}
        </h1>
      </header>
      <Turns chat={chat} />
      <div style={{ ...column, padding: "0.75rem 1rem 1rem" }}>
        <Composer chat={chat} />
      </div>
    </div>
  );
}

function OpenWorkspace({ list, turns }: ListPart & { turns: readonly Turn[] }) {
  const workspace = useScreen(list, () => list.get().workspace);
  return <Chat key={workspace} turns={workspace === "acme" ? turns : []} />;
}

function MultiModel({ turns }: { turns: readonly Turn[] }) {
  const [list] = useState(() => createChatList(turns.length > 0 ? "names" : null));
  return (
    <Sidebar.Provider>
      <ChatList list={list} />
      <Sidebar.Inset>
        <OpenWorkspace list={list} turns={turns} />
      </Sidebar.Inset>
    </Sidebar.Provider>
  );
}

const meta = {
  title: "Blocks/Multi-model chat",
  parameters: {
    screenshot: { width: 1100, height: 680 },
    layout: "fullscreen",
    docs: { story: { height: "48rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const MultiModelChat: Story = { render: () => <MultiModel turns={[first]} /> };

export const MultiModelChatEmpty: Story = { render: () => <MultiModel turns={[]} /> };
