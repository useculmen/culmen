import "@culmen/css/avatar.css";
import "@culmen/css/avatar-group.css";
import "@culmen/css/hover-card.css";
import "@culmen/css/icon.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/link-preview.css";
import "@culmen/css/markdown.css";
import "@culmen/css/message.css";
import "@culmen/css/message-actions.css";
import "@culmen/css/message-feed.css";
import "@culmen/css/prompt-editor.css";
import "@culmen/css/reactions.css";
import "@culmen/css/scope-switcher.css";
import "@culmen/css/sidebar.css";
import "@culmen/css/split-view.css";
import "@culmen/css/typing-indicator.css";
import type { ReactionChange } from "@culmen/core";
import type { MarkdownMention } from "@culmen/core/markdown";
import {
  continues,
  describe,
  older,
  options,
  plain,
  presences,
  reactTo,
  workspaces,
  type Entry,
  type Person,
  type Workspace,
} from "@culmen/conformance/samples/team-channel";
import {
  channelIcon,
  closeIcon,
  notificationIcon,
  notificationOffIcon,
  pinIcon,
  threadIcon,
} from "@culmen/icons";
import { memo, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { AvatarGroup } from "../avatar-group/avatar-group.tsx";
import { Avatar } from "../avatar/index.ts";
import { HoverCard } from "../hover-card/index.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { Icon } from "../icon/icon.tsx";
import { LinkPreview } from "../link-preview/link-preview.tsx";
import { Markdown } from "../markdown/markdown.tsx";
import { MessageActions } from "../message-actions/message-actions.tsx";
import { MessageFeed } from "../message-feed/message-feed.tsx";
import { Message } from "../message/message.tsx";
import { PromptEditor } from "../prompt-editor/prompt-editor.tsx";
import { Reactions } from "../reactions/reactions.tsx";
import { ScopeSwitcher } from "../scope-switcher/scope-switcher.tsx";
import { Sidebar } from "../sidebar/index.ts";
import { SplitView } from "../split-view/index.ts";
import { TypingIndicator } from "../typing-indicator/typing-indicator.tsx";
import { cached, createScreenStore, useScreen } from "./screen-store.ts";

interface ChannelState {
  entries: readonly Entry[];
  openThread: string | undefined;
  loading: boolean;
  typing: readonly string[];
  announce: boolean;
  jumpTo: string | undefined;
  pages: number;
}

const createChannel = (workspace: Workspace, firstThread: string | undefined) => {
  const store = createScreenStore<ChannelState>({
    entries: workspace.entries,
    openThread: firstThread,
    loading: false,
    typing: workspace.hasOlder ? ["Grace Lin"] : [],
    announce: true,
    jumpTo: undefined,
    pages: 1,
  });
  const { get, set } = store;
  const timers = new Set<ReturnType<typeof setTimeout>>();
  let sent = 0;

  const later = (delay: number, run: () => void) => {
    const timer = setTimeout(() => {
      timers.delete(timer);
      run();
    }, delay);
    timers.add(timer);
  };
  const change = (id: string, next: (entry: Entry) => Entry) =>
    set({ entries: get().entries.map((entry) => (entry.id === id ? next(entry) : entry)) });
  const changeThread = (next: (entry: Entry) => Entry) => {
    const { openThread } = get();
    if (openThread !== undefined) change(openThread, next);
  };
  const write = (text: string): Entry => ({
    id: `sent-${(sent += 1)}`,
    author: "You",
    time: Date.now(),
    text,
  });
  const thread = () => get().entries.find(({ id }) => id === get().openThread);
  const messagesOf = cached((entry: Entry | undefined) =>
    entry ? [entry, ...(entry.replies ?? [])] : [],
  );
  const loadOlder = () => {
    const { pages } = get();
    set({ loading: true });
    later(600, () =>
      set({ entries: [...older(pages), ...get().entries], pages: pages + 1, loading: false }),
    );
  };

  return {
    ...store,
    workspace,
    name: workspace.channels[0],
    stop: () => {
      for (const timer of timers) clearTimeout(timer);
      timers.clear();
    },
    isThreadOpen: () => thread() !== undefined,
    threadMessages: () => messagesOf(thread()),
    startReached: () => (workspace.hasOlder && get().pages < 5 ? loadOlder : undefined),
    openThread: (id: string) => set({ openThread: id }),
    closeThread: () => set({ openThread: undefined }),
    jumped: () => set({ jumpTo: undefined }),
    react: (id: string, reaction: ReactionChange) =>
      change(id, (entry) => reactTo(entry, reaction)),
    reactInThread: (id: string, reaction: ReactionChange) =>
      changeThread((entry) =>
        entry.id === id
          ? reactTo(entry, reaction)
          : {
              ...entry,
              replies: entry.replies!.map((each) =>
                each.id === id ? reactTo(each, reaction) : each,
              ),
            },
      ),
    reply: (text: string) =>
      changeThread((entry) => ({ ...entry, replies: [...(entry.replies ?? []), write(text)] })),
    send: (text: string) => {
      const entry = write(text);
      const { id } = entry;
      set({ entries: [...get().entries, entry], jumpTo: id });
      later(800, () => {
        change(id, (current) => ({
          ...current,
          reactions: [{ emoji: "👀", label: "Seen", by: ["Release agent"] }],
        }));
        set({ typing: ["Release agent"] });
      });
      later(2600, () => {
        set({ typing: [] });
        change(id, (current) => ({
          ...current,
          replies: [
            { ...write("I have added this to the launch notes."), author: "Release agent" },
          ],
        }));
      });
    },
  };
};

interface ChannelPart {
  channel: ReturnType<typeof createChannel>;
}

const drawMention = ({ id, label }: MarkdownMention) => (
  <HoverCard.Root>
    <HoverCard.Trigger className="culmen-markdown__mention" href={`#${encodeURIComponent(id)}`}>
      {label}
    </HoverCard.Trigger>
    <HoverCard.Content>
      <Avatar name={id} presence={presences.get(id as Person) ?? "offline"} size="sm" /> {id}
    </HoverCard.Content>
  </HoverCard.Root>
);

interface EntryMessageProps {
  entry: Entry;
  isContinued: boolean;
  onReact: (id: string, change: ReactionChange) => void;
  onOpenThread: ((id: string) => void) | undefined;
}

const EntryMessage = memo(function EntryMessage({
  entry,
  isContinued,
  onReact,
  onOpenThread,
}: EntryMessageProps) {
  const { id, author, text } = entry;
  const openThread = onOpenThread && (() => onOpenThread(id));
  return (
    <Message
      from="person"
      author={author}
      avatar={<Avatar name={author} presence={presences.get(author) ?? "online"} size="md" />}
      time={entry.time}
      edited={entry.edited}
      continued={isContinued}
      replies={openThread && entry.replies?.length}
      onOpenReplies={openThread}
    >
      <Markdown mention={drawMention}>{text}</Markdown>
      {entry.link && <LinkPreview {...entry.link} />}
      <Reactions
        reactions={entry.reactions ?? []}
        anyEmoji
        onReact={(change) => onReact(id, change)}
      />
      <MessageActions
        aria-label={`Actions for the message from ${author}`}
        copyText={plain(text)}
        actions={[
          ...(openThread
            ? [{ icon: threadIcon, label: "Reply in a thread", onSelect: openThread }]
            : []),
          { icon: pinIcon, label: "Pin", onSelect: () => {} },
        ]}
      />
    </Message>
  );
});

const entryDrawer =
  (onReact: EntryMessageProps["onReact"], onOpenThread?: EntryMessageProps["onOpenThread"]) =>
  (entry: Entry, before: Entry | undefined) => (
    <EntryMessage
      entry={entry}
      isContinued={continues(entry, before)}
      onReact={onReact}
      onOpenThread={onOpenThread}
    />
  );

const keyOf = (entry: Entry) => entry.id;

const timeOf = (entry: Entry) => entry.time;

const pane = {
  display: "grid",
  gridTemplateRows: "auto minmax(0, 1fr) auto",
  gridTemplateColumns: "minmax(0, 1fr)",
  blockSize: "100%",
} as const;

const bar = {
  display: "flex",
  alignItems: "center",
  gap: "0.5rem",
  padding: "0.5rem 1rem",
  borderBlockEnd: "var(--culmen-border-width-hairline) solid var(--culmen-color-border-default)",
} as const;

const title = { margin: 0, fontSize: "var(--culmen-font-size-300)", flex: 1 } as const;

const dense = { "--culmen-conversation-gap": "var(--culmen-space-3)" } as CSSProperties;

const promptArea = { padding: "0 1rem 0.75rem" };

interface ChannelsProps {
  workspace: Workspace;
  onWorkspaceChange: (value: string) => void;
}

function Channels({ workspace, onWorkspaceChange }: ChannelsProps) {
  return (
    <Sidebar.Root aria-label="Channels and people">
      <Sidebar.Header>
        <ScopeSwitcher
          size="lg"
          label="Workspace"
          scopes={workspaces}
          value={workspace.value}
          onValueChange={onWorkspaceChange}
        />
      </Sidebar.Header>
      <Sidebar.Content>
        <Sidebar.Group label="Channels" collapsible>
          <Sidebar.Menu>
            {workspace.channels.map((channel, index) => (
              <Sidebar.MenuItem key={channel}>
                <Sidebar.MenuLink
                  href="#"
                  icon={<Icon icon={channelIcon} decorative />}
                  current={index === 0}
                  unread={index === 1}
                  onClick={(event) => event.preventDefault()}
                >
                  {channel}
                </Sidebar.MenuLink>
              </Sidebar.MenuItem>
            ))}
          </Sidebar.Menu>
        </Sidebar.Group>
        <Sidebar.Group label="People and agents" collapsible>
          <Sidebar.Menu>
            {workspace.people.map(({ name, presence }) => (
              <Sidebar.MenuItem key={name}>
                <Sidebar.MenuLink
                  href="#"
                  icon={<Avatar name={name} presence={presence} size="sm" />}
                  onClick={(event) => event.preventDefault()}
                >
                  {name}
                </Sidebar.MenuLink>
              </Sidebar.MenuItem>
            ))}
          </Sidebar.Menu>
        </Sidebar.Group>
      </Sidebar.Content>
    </Sidebar.Root>
  );
}

function Panes({ channel, children }: ChannelPart & { children: ReactNode }) {
  const isOpen = useScreen(channel, channel.isThreadOpen);
  return (
    <SplitView.Root
      open={isOpen}
      style={
        {
          blockSize: "100dvh",
          "--culmen-split-view-list-size": "calc(100% - 24rem)",
        } as CSSProperties
      }
    >
      {children}
    </SplitView.Root>
  );
}

function AnnounceSwitch({ channel }: ChannelPart) {
  const isOn = useScreen(channel, () => channel.get().announce);
  return (
    <IconButton
      icon={isOn ? notificationIcon : notificationOffIcon}
      aria-label="Announce new messages"
      aria-pressed={isOn}
      onClick={() => channel.set({ announce: !isOn })}
    />
  );
}

function ChannelFeed({ channel }: ChannelPart) {
  const [drawEntry] = useState(() => entryDrawer(channel.react, channel.openThread));
  const entries = useScreen(channel, () => channel.get().entries);
  const announce = useScreen(channel, () => channel.get().announce);
  const jumpTo = useScreen(channel, () => channel.get().jumpTo);
  const loading = useScreen(channel, () => channel.get().loading);
  const onStartReached = useScreen(channel, channel.startReached);
  return (
    <MessageFeed
      aria-label={`Messages in ${channel.name}`}
      style={dense}
      items={entries}
      itemKey={keyOf}
      time={timeOf}
      describe={describe}
      announce={announce}
      unreadFrom="support"
      jumpTo={jumpTo}
      onJump={channel.jumped}
      status={loading ? "running" : "done"}
      onStartReached={onStartReached}
    >
      {drawEntry}
    </MessageFeed>
  );
}

function Typing({ channel }: ChannelPart) {
  return <TypingIndicator names={useScreen(channel, () => channel.get().typing)} />;
}

function ThreadFeed({ channel }: ChannelPart) {
  const [drawEntry] = useState(() => entryDrawer(channel.reactInThread));
  const messages = useScreen(channel, channel.threadMessages);
  return (
    <MessageFeed
      aria-label="Messages in the thread"
      style={dense}
      items={messages}
      itemKey={keyOf}
      describe={describe}
    >
      {drawEntry}
    </MessageFeed>
  );
}

function Thread({ channel }: ChannelPart) {
  const isOpen = useScreen(channel, channel.isThreadOpen);
  if (!isOpen) return null;
  return (
    <SplitView.Detail>
      <section aria-label="Thread" style={pane}>
        <header style={bar}>
          <h2 style={title}>Thread</h2>
          <IconButton
            icon={closeIcon}
            aria-label="Close the thread"
            onClick={channel.closeThread}
          />
        </header>
        <ThreadFeed channel={channel} />
        <div style={promptArea}>
          <PromptEditor
            aria-label="Reply in the thread"
            placeholder="Reply"
            mentions={options}
            onSubmit={(_, text) => channel.reply(text)}
          />
        </div>
      </section>
    </SplitView.Detail>
  );
}

function Channel({ workspace, thread }: { workspace: Workspace; thread: string | undefined }) {
  const [channel] = useState(() => createChannel(workspace, thread));
  useEffect(() => channel.stop, [channel]);
  return (
    <Panes channel={channel}>
      <SplitView.List>
        <div style={pane}>
          <header style={bar}>
            <Sidebar.Trigger />
            <h1 style={title}># {channel.name}</h1>
            <AvatarGroup
              aria-label={`People in ${channel.name}`}
              size="sm"
              people={workspace.people}
              total={workspace.members}
            />
            <AnnounceSwitch channel={channel} />
          </header>
          <ChannelFeed channel={channel} />
          <div style={promptArea}>
            <Typing channel={channel} />
            <PromptEditor
              aria-label={`Message ${channel.name}`}
              placeholder={`Message #${channel.name}`}
              mentions={options}
              formatting
              emoji
              onAttach={() => {}}
              onSubmit={(_, text) => channel.send(text)}
            />
          </div>
        </div>
      </SplitView.List>
      <Thread channel={channel} />
    </Panes>
  );
}

function TeamChat({ thread }: { thread?: string }) {
  const [workspace, setWorkspace] = useState<Workspace>(workspaces[0]);
  return (
    <Sidebar.Provider>
      <Channels
        workspace={workspace}
        onWorkspaceChange={(value) =>
          setWorkspace(workspaces.find((entry) => entry.value === value)!)
        }
      />
      <Sidebar.Inset>
        <Channel
          key={workspace.value}
          workspace={workspace}
          thread={workspace === workspaces[0] ? thread : undefined}
        />
      </Sidebar.Inset>
    </Sidebar.Provider>
  );
}

const meta = {
  title: "Blocks/Team channel",
  parameters: {
    screenshot: { width: 1280, height: 760 },
    layout: "fullscreen",
    docs: { story: { height: "48rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const TeamChannel: Story = { render: () => <TeamChat /> };

export const TeamChannelWithAThread: Story = { render: () => <TeamChat thread="staging" /> };
