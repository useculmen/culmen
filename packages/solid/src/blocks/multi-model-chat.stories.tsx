import "@culmen/css/conversation.css";
import "@culmen/css/highlight.css";
import "@culmen/css/icon.css";
import "@culmen/css/markdown.css";
import "@culmen/css/message.css";
import "@culmen/css/message-actions.css";
import "@culmen/css/model-picker.css";
import "@culmen/css/prompt-editor.css";
import "@culmen/css/response-compare.css";
import "@culmen/css/sidebar.css";
import "@culmen/css/visually-hidden.css";
import "@culmen/css/input-group.css";
import { findMatches, type Model, type QueuedPrompt } from "@culmen/core";
import { archiveIcon, editIcon } from "@culmen/icons";
import { createMemo, createEffect, createSignal, For, Show, untrack } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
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
import { SidebarSections } from "../sidebar/sections.tsx";
import { Sidebar } from "../sidebar/sidebar.tsx";
import { createReplay } from "../story-support/replay.tsx";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";

const models: readonly Model[] = [
  {
    value: "swift",
    label: "Swift 2",
    provider: "North",
    description: "Quick responses to everyday questions",
    abilities: ["Images"],
  },
  {
    value: "deep",
    label: "Deep 2",
    provider: "North",
    description: "Hard problems that take longer",
    abilities: ["Images", "Web search"],
  },
  {
    value: "draft",
    label: "Draft",
    provider: "Harbor",
    description: "Writing and editing",
    abilities: ["Web search"],
  },
  {
    value: "small",
    label: "Small",
    provider: "This device",
    description: "Private and works offline",
  },
];

const labels = new Map(models.map(({ value, label }) => [value, label]));

const folders = [
  {
    id: "launch",
    label: "Launch",
    chats: [
      { id: "names", title: "Names for the export feature" },
      { id: "announcement", title: "Launch announcement, second draft" },
      { id: "pricing", title: "Questions about the new pricing" },
    ],
  },
  {
    id: "research",
    label: "Research",
    chats: [
      { id: "interviews", title: "Themes from the customer interviews", unread: true },
      { id: "survey", title: "Clean up the survey export" },
    ],
  },
];

const answers: Record<string, readonly string[]> = {
  swift: [
    "**Take it with you.** It says what people gain, and it is short enough for a button.",
    "Export everything you made here, in the format you already use.",
  ],
  deep: [
    "I would pick a name that says what happens, because people look for it in a menu:\n\n- **Export** is the word they search for.\n- **Download a copy** makes clear that the original stays.\n\nKeep a playful name for the announcement.",
    "Your work leaves with you. Export a page or the whole project, open it in the tools you already have, and keep the original here.",
  ],
  draft: [
    "Three to try: **Pack up**, **Send out** and **Carry over**. The first is the friendliest.",
    "Pack up a page or a whole project and carry on in the tools you already use.",
  ],
  small: [
    "Call it **Export**. People already know the word.",
    "You can now export pages and projects.",
  ],
};

interface Turn {
  id: string;
  question: string;
  models: readonly string[];
  round: number;
  used: string | null;
}

const first: Turn = {
  id: "first",
  question: "What should we call the export feature? One or two words that fit on a button.",
  models: ["swift", "deep"],
  round: 0,
  used: "deep",
};

function ChatList(props: { current: string | null }) {
  const [query, setQuery] = createSignal("");
  const [order, setOrder] = createSignal<readonly string[]>(folders.map(({ id }) => id));
  const [current, setCurrent] = createSignal(untrack(() => props.current));
  const sections = createMemo(() =>
    order().flatMap((id) => {
      const folder = folders.find((candidate) => candidate.id === id)!;
      const text = query().trim();
      const chats = text
        ? folder.chats.filter(({ title }) => findMatches(title, text).length > 0)
        : folder.chats;
      return chats.length > 0 ? [{ ...folder, chats }] : [];
    }),
  );
  return (
    <Sidebar.Root aria-label="Chats">
      <Sidebar.Header>
        <Sidebar.Menu>
          <Sidebar.MenuItem>
            <Sidebar.MenuButton icon={<Icon icon="edit" decorative />}>New chat</Sidebar.MenuButton>
          </Sidebar.MenuItem>
        </Sidebar.Menu>
        <InputGroup
          label={<VisuallyHidden>Search chats</VisuallyHidden>}
          placeholder="Search chats"
          type="search"
          name="query"
          size="sm"
          start={<Icon icon="search" decorative />}
          value={query()}
          onValueChange={setQuery}
        />
      </Sidebar.Header>
      <Sidebar.Content>
        <Show when={sections().length === 0}>
          <p
            role="status"
            style={{ margin: 0, padding: "0.5rem", color: "var(--culmen-color-fg-muted)" }}
          >
            No chat matches
          </p>
        </Show>
        <SidebarSections sections={sections()} onOrderChange={setOrder}>
          {(section) => (
            <Sidebar.Group label={section().label} collapsible>
              <Sidebar.Menu>
                <For each={section().chats} keyed={(chat) => chat.id}>
                  {(chat) => (
                    <Sidebar.MenuItem>
                      <Sidebar.MenuLink
                        href="#"
                        current={current() === chat().id}
                        unread={chat().unread ?? false}
                        onClick={(event) => {
                          event.preventDefault();
                          setCurrent(chat().id);
                        }}
                      >
                        <Highlight text={chat().title} query={query().trim()} />
                      </Sidebar.MenuLink>
                      <Sidebar.ItemActions>
                        <Sidebar.ItemMenu
                          aria-label={`Actions for ${chat().title}`}
                          items={[
                            { id: "rename", label: "Rename", icon: editIcon, onSelect: () => {} },
                            {
                              id: "archive",
                              label: "Archive",
                              icon: archiveIcon,
                              onSelect: () => {},
                            },
                          ]}
                        />
                      </Sidebar.ItemActions>
                    </Sidebar.MenuItem>
                  )}
                </For>
              </Sidebar.Menu>
            </Sidebar.Group>
          )}
        </SidebarSections>
      </Sidebar.Content>
    </Sidebar.Root>
  );
}

function Chat(props: { turns: readonly Turn[] }) {
  const [turns, setTurns] = createSignal(untrack(() => props.turns));
  const [chosen, setChosen] = createSignal(["swift", "deep"]);
  const [queue, setQueue] = createSignal<readonly QueuedPrompt[]>([]);
  const replays = new Map(
    models.map(({ value }, index) => [value, createReplay(answers[value]![1]!, 60 + index * 30)]),
  );
  const last = () => turns().at(-1);
  const live = (turn: Turn) => turn.round > 0 && turn.id === last()?.id;
  const answer = (turn: Turn, model: string) =>
    live(turn) ? replays.get(model)!.text() : answers[model]![turn.round]!;
  const working = (turn: Turn, model: string) => live(turn) && replays.get(model)!.streaming();
  const streaming = () => {
    const turn = last();
    return turn !== undefined && turn.models.some((model) => working(turn, model));
  };
  const ask = (question: string) => {
    const asked = untrack(chosen);
    setTurns((earlier) => [
      ...earlier,
      { id: `turn-${earlier.length}`, question, models: asked, round: 1, used: null },
    ]);
    for (const model of asked) replays.get(model)!.start();
  };
  createEffect(streaming, (busy) => {
    const [waiting, ...rest] = untrack(queue);
    if (busy || !waiting) return;
    setQueue(rest);
    ask(waiting.text);
  });
  const use = (id: string, used: string | null) =>
    setTurns((all) => all.map((turn) => (turn.id === id ? { ...turn, used } : turn)));
  let next = 0;
  return (
    <div
      style={{
        display: "grid",
        "grid-template-rows": "auto minmax(0, 1fr) auto",
        "grid-template-columns": "minmax(0, 1fr)",
        "block-size": "100dvh",
      }}
    >
      <header
        style={{ display: "flex", "align-items": "center", gap: "0.5rem", padding: "0.5rem 1rem" }}
      >
        <Sidebar.Trigger />
        <h1 style={{ margin: 0, "font-size": "var(--culmen-font-size-300)" }}>
          {props.turns.length > 0 ? "Names for the export feature" : "New chat"}
        </h1>
      </header>
      <Show
        when={turns().length > 0}
        fallback={
          <div style={{ display: "grid", "place-content": "center", padding: "1rem" }}>
            <h2 style={{ margin: 0, "font-size": "var(--culmen-font-size-600)" }}>
              What do you want to compare?
            </h2>
          </div>
        }
      >
        <div style={{ ...column, padding: "0 1rem" }}>
          <Conversation
            aria-label="Names for the export feature"
            style={{ "--culmen-conversation-max": "100%" }}
          >
            <For each={turns()} keyed={(turn) => turn.id}>
              {(turn) => (
                <>
                  <Message from="user" author="You">
                    {turn().question}
                  </Message>
                  <ResponseCompare
                    aria-label={`Responses to: ${turn().question}`}
                    responses={turn().models.map((id) => ({ id, label: labels.get(id)! }))}
                    primary={turn().used}
                    onPrimaryChange={(used) => use(turn().id, used)}
                  >
                    {(response) => (
                      <>
                        <Markdown streaming={working(turn(), response().id)}>
                          {answer(turn(), response().id)}
                        </Markdown>
                        <MessageActions
                          aria-label={`Actions for the response from ${response().label}`}
                          copyText={answer(turn(), response().id)}
                        />
                      </>
                    )}
                  </ResponseCompare>
                </>
              )}
            </For>
          </Conversation>
        </div>
      </Show>
      <div style={{ ...column, padding: "0.75rem 1rem 1rem" }}>
        <PromptEditor
          aria-label="Message the chosen models"
          placeholder="Ask every chosen model"
          onAttach={() => {}}
          streaming={streaming()}
          queue={queue()}
          onQueue={(_, text) =>
            setQueue((waiting) => [...waiting, { id: `queued-${next++}`, text }])
          }
          onRemoveQueued={(id) =>
            setQueue((waiting) => waiting.filter((prompt) => prompt.id !== id))
          }
          onSubmit={(_, text) => ask(text)}
          onStop={() => replays.forEach((replay) => replay.stop())}
          end={
            <ModelPicker
              multiple
              models={models}
              value={chosen()}
              onValueChange={(value, details) => {
                if (value.length === 0) details.cancel();
                else setChosen(value);
              }}
            />
          }
        />
      </div>
    </div>
  );
}

const column = {
  "box-sizing": "border-box",
  "inline-size": "100%",
  "max-inline-size": "60rem",
  "min-block-size": 0,
  "margin-inline": "auto",
} as const;

const page = (turns: readonly Turn[]) => () => (
  <Sidebar.Provider>
    <ChatList current={turns.length > 0 ? "names" : null} />
    <Sidebar.Inset>
      <Chat turns={turns} />
    </Sidebar.Inset>
  </Sidebar.Provider>
);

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

export const MultiModelChat: Story = { render: page([first]) };

export const MultiModelChatEmpty: Story = { render: page([]) };
