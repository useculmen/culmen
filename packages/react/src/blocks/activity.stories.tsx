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
import {
  channels,
  happenings,
  messageOf,
  plain,
  shortTime,
  type Entry,
  type Happening,
} from "@culmen/conformance/samples/activity";
import { arrowLeftIcon } from "@culmen/icons";
import { memo, useState, type ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Avatar } from "../avatar/index.ts";
import { Empty } from "../empty/index.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { LinkList } from "../link-list/index.ts";
import { Markdown } from "../markdown/markdown.tsx";
import { MessageFeed } from "../message-feed/message-feed.tsx";
import { Message } from "../message/message.tsx";
import { PromptEditor } from "../prompt-editor/prompt-editor.tsx";
import { SplitView } from "../split-view/index.ts";
import { Tabs } from "../tabs/index.ts";
import { Toggle } from "../toggle/toggle.tsx";
import { cached, createScreenStore, useScreen } from "./screen-store.ts";

const muted = {
  color: "var(--culmen-color-fg-muted)",
  fontSize: "var(--culmen-font-size-200)",
} as const;

const clipped = { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } as const;

interface ActivityState {
  items: readonly Happening[];
  open: string | undefined;
}

const createActivity = (open: string | undefined) => {
  const store = createScreenStore<ActivityState>({ items: happenings, open });
  const { get, set } = store;
  const savedOf = cached((items: readonly Happening[]) => items.filter(({ saved }) => saved));
  const withChange = (id: string, next: Partial<Happening>) =>
    get().items.map((item) => (item.id === id ? { ...item, ...next } : item));
  return {
    ...store,
    shown: () => get().items.find(({ id }) => id === get().open),
    saved: () => savedOf(get().items),
    unread: () => get().items.filter((item) => item.unread).length,
    show: (id: string) => set({ open: id, items: withChange(id, { unread: false }) }),
    save: (saved: boolean) => {
      const { open: id } = get();
      if (id !== undefined) set({ items: withChange(id, { saved }) });
    },
    close: () => set({ open: undefined }),
  };
};

interface ActivityPart {
  activity: ReturnType<typeof createActivity>;
}

interface RowProps {
  item: Happening;
  isOpen: boolean;
  onOpen: (id: string) => void;
}

const Row = memo(function Row({ item, isOpen, onOpen }: RowProps) {
  const { id, who, what, channel, unread } = item;
  const { time, text } = messageOf(item);
  return (
    <LinkList.Item
      href="#"
      current={isOpen}
      onClick={(event) => {
        event.preventDefault();
        onOpen(id);
      }}
      style={{
        display: "grid",
        gridTemplateColumns: "auto minmax(0, 1fr) auto",
        gap: "0 0.75rem",
        alignItems: "center",
      }}
    >
      <span aria-hidden="true" style={{ gridRow: "1 / span 2" }}>
        <Avatar name={who} />
      </span>
      <span style={{ ...clipped, fontWeight: unread ? 600 : 400 }}>
        {who} {what} in #{channel}
        {unread && ", unread"}
      </span>
      <span style={muted}>{shortTime.format(new Date(time))}</span>
      <span style={{ ...muted, ...clipped, gridColumn: "2 / -1" }}>{plain(text)}</span>
    </LinkList.Item>
  );
});

interface RowsProps extends ActivityPart {
  read: () => readonly Happening[];
  empty: string;
}

function Rows({ activity, read, empty }: RowsProps) {
  const items = useScreen(activity, read);
  const open = useScreen(activity, () => activity.get().open);
  if (items.length === 0)
    return (
      <Empty.Root>
        <Empty.Title level={2}>{empty}</Empty.Title>
      </Empty.Root>
    );
  return (
    <LinkList.Root>
      {items.map((item) => (
        <Row key={item.id} item={item} isOpen={open === item.id} onOpen={activity.show} />
      ))}
    </LinkList.Root>
  );
}

function ForYou({ activity }: ActivityPart) {
  const unread = useScreen(activity, activity.unread);
  return <>For you{unread > 0 ? ` (${unread} unread)` : ""}</>;
}

function Panes({ activity, children }: ActivityPart & { children: ReactNode }) {
  const isOpen = useScreen(activity, () => activity.shown() !== undefined);
  return (
    <SplitView.Root open={isOpen} style={{ blockSize: "100dvh" }}>
      {children}
    </SplitView.Root>
  );
}

function NothingOpen() {
  return (
    <div style={{ display: "grid", placeItems: "center", blockSize: "100%" }}>
      <Empty.Root>
        <Empty.Title level={2}>Nothing open</Empty.Title>
        <Empty.Description>Pick something to see it in its conversation.</Empty.Description>
      </Empty.Root>
    </div>
  );
}

function SaveSwitch({ activity }: ActivityPart) {
  const isSaved = useScreen(activity, () => activity.shown()?.saved ?? false);
  return (
    <Toggle pressed={isSaved} onPressedChange={activity.save} size="sm">
      {isSaved ? "Saved" : "Save"}
    </Toggle>
  );
}

const keyOf = (entry: Entry) => entry.id;

const timeOf = (entry: Entry) => entry.time;

const describe = ({ author, text }: Entry) => `${author}: ${plain(text)}`;

const drawEntry = ({ author, time, text }: Entry) => (
  <Message from="person" author={author} avatar={<Avatar name={author} />} time={time}>
    <Markdown>{text}</Markdown>
  </Message>
);

const ChannelPrompt = memo(function ChannelPrompt({
  channel,
  onSend,
}: {
  channel: string;
  onSend: (channel: string, text: string) => void;
}) {
  return (
    <div style={{ padding: "0 1rem 0.75rem" }}>
      <PromptEditor
        aria-label={`Message ${channel}`}
        placeholder={`Message #${channel}`}
        onSubmit={(_, text) => onSend(channel, text)}
      />
    </div>
  );
});

const createSent = () => {
  const store = createScreenStore<{ sent: readonly (Entry & { channel: string })[] }>({ sent: [] });
  return {
    ...store,
    send: (channel: string, text: string) => {
      const { sent } = store.get();
      const entry = {
        id: `sent-${sent.length}`,
        channel,
        author: "You",
        time: new Date().toISOString(),
        text,
      };
      store.set({ sent: [...sent, entry] });
    },
  };
};

interface DiscussionProps {
  channel: string;
  message: string;
}

function Discussion({ channel, message }: DiscussionProps) {
  const [own] = useState(createSent);
  const sent = useScreen(own, () => own.get().sent);
  return (
    <>
      <MessageFeed
        aria-label={`Messages in ${channel}`}
        items={[...channels[channel]!, ...sent.filter((entry) => entry.channel === channel)]}
        itemKey={keyOf}
        time={timeOf}
        describe={describe}
        jumpTo={message}
      >
        {drawEntry}
      </MessageFeed>
      <ChannelPrompt channel={channel} onSend={own.send} />
    </>
  );
}

function Detail({ activity }: ActivityPart) {
  const channel = useScreen(activity, () => activity.shown()?.channel);
  const message = useScreen(activity, () => activity.shown()?.message);
  if (channel === undefined || message === undefined) return <NothingOpen />;
  return (
    <section
      aria-label={`#${channel}`}
      style={{
        display: "grid",
        gridTemplateRows: "auto minmax(0, 1fr) auto",
        gridTemplateColumns: "minmax(0, 1fr)",
        blockSize: "100%",
      }}
    >
      <header
        style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.5rem 1rem" }}
      >
        <IconButton icon={arrowLeftIcon} aria-label="Back to the list" onClick={activity.close} />
        <h2 style={{ flex: 1, margin: 0, fontSize: "var(--culmen-font-size-300)" }}># {channel}</h2>
        <SaveSwitch activity={activity} />
      </header>
      <Discussion channel={channel} message={message} />
    </section>
  );
}

function Activity({ tab, open }: { tab: "activity" | "saved"; open?: string }) {
  const [activity] = useState(() => createActivity(open));
  return (
    <Panes activity={activity}>
      <SplitView.List>
        <main style={{ padding: "0.75rem" }}>
          <h1 style={{ margin: "0 0 0.5rem", fontSize: "var(--culmen-font-size-500)" }}>
            Activity
          </h1>
          <Tabs.Root defaultValue={tab}>
            <Tabs.List aria-label="What to show">
              <Tabs.Tab value="activity">
                <ForYou activity={activity} />
              </Tabs.Tab>
              <Tabs.Tab value="saved">Saved</Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="activity">
              <Rows activity={activity} read={() => activity.get().items} empty="Nothing new" />
            </Tabs.Panel>
            <Tabs.Panel value="saved">
              <Rows activity={activity} read={activity.saved} empty="Nothing saved yet" />
            </Tabs.Panel>
          </Tabs.Root>
        </main>
      </SplitView.List>
      <SplitView.Detail>
        <Detail activity={activity} />
      </SplitView.Detail>
    </Panes>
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
