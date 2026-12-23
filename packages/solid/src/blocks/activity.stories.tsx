import "@culmen/css/avatar.css";
import "@culmen/css/empty.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/link-list.css";
import "@culmen/css/markdown.css";
import "@culmen/css/message.css";
import "@culmen/css/message-feed.css";
import "@culmen/css/prompt-editor.css";
import "@culmen/css/split-view.css";
import "@culmen/css/tabs.css";
import "@culmen/css/toggle.css";
import { arrowLeftIcon } from "@culmen/icons";
import { createMemo, createSignal, For, Show, untrack } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Avatar } from "../avatar/avatar.tsx";
import { Empty } from "../empty/empty.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { LinkList } from "../link-list/link-list.tsx";
import { Markdown } from "../markdown/markdown.tsx";
import { MessageFeed } from "../message-feed/message-feed.tsx";
import { Message } from "../message/message.tsx";
import { PromptEditor } from "../prompt-editor/prompt-editor.tsx";
import { SplitView } from "../split-view/split-view.tsx";
import { Tabs } from "../tabs/tabs.tsx";
import { Toggle } from "../toggle/toggle.tsx";

interface Entry {
  id: string;
  author: string;
  time: string;
  text: string;
}

interface Happening {
  id: string;
  who: string;
  what: string;
  channel: string;
  message: string;
  unread: boolean;
  saved: boolean;
}

const channels: Readonly<Record<string, readonly Entry[]>> = {
  launch: [
    {
      id: "page",
      author: "Grace Lin",
      time: "2025-10-13T15:20:00",
      text: "The launch page is ready to read. **Please comment by Tuesday evening.**",
    },
    {
      id: "date",
      author: "Ada Lindqvist",
      time: "2025-10-14T09:12:00",
      text: "@You can we ship the retry fix on Thursday with the settings page, or should it go out alone today?",
    },
    {
      id: "tickets",
      author: "Omar Haddad",
      time: "2025-10-14T09:48:00",
      text: "Support has eleven open tickets that it would close.",
    },
  ],
  support: [
    {
      id: "steps",
      author: "You",
      time: "2025-10-13T11:02:00",
      text: "To send a failed file again, open **Uploads**, choose the file and press **Try again**.",
    },
    {
      id: "steps-reply",
      author: "Support agent",
      time: "2025-10-13T11:03:00",
      text: "I have added these steps to the help page, and sent them to the four people who asked this week.",
    },
  ],
  design: [
    {
      id: "empty",
      author: "Grace Lin",
      time: "2025-10-10T16:40:00",
      text: "New drawings for the empty list. The second one says what to do next, so I would take that.",
    },
  ],
};

const happenings: readonly Happening[] = [
  {
    id: "mention",
    who: "Ada Lindqvist",
    what: "mentioned you",
    channel: "launch",
    message: "date",
    unread: false,
    saved: false,
  },
  {
    id: "reply",
    who: "Support agent",
    what: "replied to you",
    channel: "support",
    message: "steps-reply",
    unread: true,
    saved: true,
  },
  {
    id: "drawings",
    who: "Grace Lin",
    what: "asked for your review",
    channel: "design",
    message: "empty",
    unread: false,
    saved: true,
  },
];

const messageOf = ({ channel, message }: Happening) =>
  channels[channel]!.find(({ id }) => id === message)!;

const shortTime = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" });

const muted = {
  color: "var(--culmen-color-fg-muted)",
  "font-size": "var(--culmen-font-size-200)",
} as const;

const clipped = {
  overflow: "hidden",
  "text-overflow": "ellipsis",
  "white-space": "nowrap",
} as const;

const plain = (text: string) => text.replaceAll("**", "");

function Rows(props: {
  items: readonly Happening[];
  empty: string;
  open: string | undefined;
  onOpen: (id: string) => void;
}) {
  return (
    <Show
      when={props.items.length > 0}
      fallback={
        <Empty.Root>
          <Empty.Title level={2}>{props.empty}</Empty.Title>
        </Empty.Root>
      }
    >
      <LinkList.Root>
        <For each={props.items} keyed={(item) => item.id}>
          {(item) => (
            <LinkList.Item
              href="#"
              current={props.open === item().id}
              onClick={(event) => {
                event.preventDefault();
                props.onOpen(item().id);
              }}
              style={{
                display: "grid",
                "grid-template-columns": "auto minmax(0, 1fr) auto",
                gap: "0 0.75rem",
                "align-items": "center",
              }}
            >
              <span aria-hidden="true" style={{ "grid-row": "1 / span 2" }}>
                <Avatar name={item().who} />
              </span>
              <span style={{ ...clipped, "font-weight": item().unread ? 600 : 400 }}>
                {item().who} {item().what} in #{item().channel}
                <Show when={item().unread}>, unread</Show>
              </span>
              <span style={muted}>{shortTime.format(new Date(messageOf(item()).time))}</span>
              <span style={{ ...muted, ...clipped, "grid-column": "2 / -1" }}>
                {plain(messageOf(item()).text)}
              </span>
            </LinkList.Item>
          )}
        </For>
      </LinkList.Root>
    </Show>
  );
}

function Detail(props: { item: Happening; onSave: (saved: boolean) => void; onBack: () => void }) {
  const [sent, setSent] = createSignal<readonly Entry[]>([]);
  return (
    <section
      aria-label={`#${props.item.channel}`}
      style={{
        display: "grid",
        "grid-template-rows": "auto minmax(0, 1fr) auto",
        "grid-template-columns": "minmax(0, 1fr)",
        "block-size": "100%",
      }}
    >
      <header
        style={{ display: "flex", "align-items": "center", gap: "0.5rem", padding: "0.5rem 1rem" }}
      >
        <IconButton icon={arrowLeftIcon} aria-label="Back to the list" onClick={props.onBack} />
        <h2 style={{ flex: 1, margin: 0, "font-size": "var(--culmen-font-size-300)" }}>
          # {props.item.channel}
        </h2>
        <Toggle pressed={props.item.saved} onPressedChange={props.onSave} size="sm">
          {props.item.saved ? "Saved" : "Save"}
        </Toggle>
      </header>
      <MessageFeed
        aria-label={`Messages in ${props.item.channel}`}
        items={[...channels[props.item.channel]!, ...sent()]}
        itemKey={(entry) => entry.id}
        time={(entry) => entry.time}
        describe={(entry) => `${entry.author}: ${plain(entry.text)}`}
        jumpTo={props.item.message}
      >
        {(entry) => (
          <Message
            from="person"
            author={entry().author}
            avatar={<Avatar name={entry().author} />}
            time={entry().time}
          >
            <Markdown>{entry().text}</Markdown>
          </Message>
        )}
      </MessageFeed>
      <div style={{ padding: "0 1rem 0.75rem" }}>
        <PromptEditor
          aria-label={`Message ${props.item.channel}`}
          placeholder={`Message #${props.item.channel}`}
          onSubmit={(_, text) =>
            setSent((earlier) => [
              ...earlier,
              {
                id: `sent-${earlier.length}`,
                author: "You",
                time: new Date().toISOString(),
                text,
              },
            ])
          }
        />
      </div>
    </section>
  );
}

function Activity(props: { tab: "activity" | "saved"; open?: string }) {
  const [items, setItems] = createSignal(happenings);
  const [open, setOpen] = createSignal(untrack(() => props.open));
  const shown = createMemo(() => items().find(({ id }) => id === open()));
  const change = (id: string, next: Partial<Happening>) =>
    setItems((all) => all.map((item) => (item.id === id ? { ...item, ...next } : item)));
  const show = (id: string) => {
    setOpen(id);
    change(id, { unread: false });
  };
  const unread = () => items().filter((item) => item.unread).length;
  return (
    <SplitView.Root open={shown() !== undefined} style={{ "block-size": "100dvh" }}>
      <SplitView.List>
        <main style={{ padding: "0.75rem" }}>
          <h1 style={{ margin: "0 0 0.5rem", "font-size": "var(--culmen-font-size-500)" }}>
            Activity
          </h1>
          <Tabs.Root defaultValue={props.tab}>
            <Tabs.List aria-label="What to show">
              <Tabs.Tab value="activity">
                For you{unread() > 0 ? ` (${unread()} unread)` : ""}
              </Tabs.Tab>
              <Tabs.Tab value="saved">Saved</Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="activity">
              <Rows items={items()} empty="Nothing new" open={open()} onOpen={show} />
            </Tabs.Panel>
            <Tabs.Panel value="saved">
              <Rows
                items={items().filter(({ saved }) => saved)}
                empty="Nothing saved yet"
                open={open()}
                onOpen={show}
              />
            </Tabs.Panel>
          </Tabs.Root>
        </main>
      </SplitView.List>
      <SplitView.Detail>
        <Show
          when={shown()}
          fallback={
            <div style={{ display: "grid", "place-items": "center", "block-size": "100%" }}>
              <Empty.Root>
                <Empty.Title level={2}>Nothing open</Empty.Title>
                <Empty.Description>Pick something to see it in its conversation.</Empty.Description>
              </Empty.Root>
            </div>
          }
        >
          {(item) => (
            <Detail
              item={item()}
              onSave={(saved) => change(item().id, { saved })}
              onBack={() => setOpen(undefined)}
            />
          )}
        </Show>
      </SplitView.Detail>
    </SplitView.Root>
  );
}

const meta = {
  title: "Blocks/Activity and saved items",
  parameters: {
    screenshot: { width: 1100, height: 640 },
    layout: "fullscreen",
    docs: { story: { height: "40rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const ActivityForYou: Story = { render: () => <Activity tab="activity" open="mention" /> };

export const SavedItems: Story = { render: () => <Activity tab="saved" /> };
