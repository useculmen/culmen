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
import type { MarkdownMention } from "@culmen/core/markdown";
import { createSignal, For, onCleanup, Show, untrack, type Accessor } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { AvatarGroup } from "../avatar-group/avatar-group.tsx";
import { Avatar } from "../avatar/avatar.tsx";
import { HoverCard } from "../hover-card/hover-card.tsx";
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
import { Sidebar } from "../sidebar/sidebar.tsx";
import { SplitView } from "../split-view/split-view.tsx";
import { TypingIndicator } from "../typing-indicator/typing-indicator.tsx";

function Mention(mention: MarkdownMention) {
  return (
    <HoverCard.Root>
      <HoverCard.Trigger
        class="culmen-markdown__mention"
        href={`#${encodeURIComponent(mention.id)}`}
      >
        {mention.label}
      </HoverCard.Trigger>
      <HoverCard.Content>
        <Avatar
          name={mention.id}
          presence={presences.get(mention.id as Person) ?? "offline"}
          size="sm"
        />{" "}
        {mention.id}
      </HoverCard.Content>
    </HoverCard.Root>
  );
}

function EntryMessage(props: {
  entry: Entry;
  before: Entry | undefined;
  onReact: (change: ReactionChange) => void;
  onOpenThread?: (() => void) | undefined;
}) {
  return (
    <Message
      from="person"
      author={props.entry.author}
      avatar={
        <Avatar
          name={props.entry.author}
          presence={presences.get(props.entry.author) ?? "online"}
          size="md"
        />
      }
      time={props.entry.time}
      edited={props.entry.edited}
      continued={continues(props.entry, props.before)}
      replies={props.onOpenThread && props.entry.replies?.length}
      onOpenReplies={props.onOpenThread}
    >
      <Markdown mention={Mention}>{props.entry.text}</Markdown>
      <Show when={props.entry.link}>{(link) => <LinkPreview {...link()} />}</Show>
      <Reactions reactions={props.entry.reactions ?? []} anyEmoji onReact={props.onReact} />
      <MessageActions
        aria-label={`Actions for the message from ${props.entry.author}`}
        copyText={plain(props.entry.text)}
        actions={[
          ...(props.onOpenThread
            ? [{ icon: threadIcon, label: "Reply in a thread", onSelect: props.onOpenThread }]
            : []),
          { icon: pinIcon, label: "Pin", onSelect: () => {} },
        ]}
      />
    </Message>
  );
}

const pane = {
  display: "grid",
  "grid-template-rows": "auto minmax(0, 1fr) auto",
  "grid-template-columns": "minmax(0, 1fr)",
  "block-size": "100%",
} as const;

const bar = {
  display: "flex",
  "align-items": "center",
  gap: "0.5rem",
  padding: "0.5rem 1rem",
  "border-block-end":
    "var(--culmen-border-width-hairline) solid var(--culmen-color-border-default)",
} as const;

const title = { margin: 0, "font-size": "var(--culmen-font-size-300)" } as const;

const dense = { "--culmen-conversation-gap": "var(--culmen-space-3)" } as const;

function Channels(props: { workspace: Workspace; onWorkspaceChange: (value: string) => void }) {
  return (
    <Sidebar.Root aria-label="Channels and people">
      <Sidebar.Header>
        <ScopeSwitcher
          size="lg"
          label="Workspace"
          scopes={workspaces}
          value={props.workspace.value}
          onValueChange={props.onWorkspaceChange}
        />
      </Sidebar.Header>
      <Sidebar.Content>
        <Sidebar.Group label="Channels" collapsible>
          <Sidebar.Menu>
            <For each={props.workspace.channels}>
              {(channel, index) => (
                <Sidebar.MenuItem>
                  <Sidebar.MenuLink
                    href="#"
                    icon={<Icon icon={channelIcon} decorative />}
                    current={index() === 0}
                    unread={index() === 1}
                    onClick={(event) => event.preventDefault()}
                  >
                    {channel}
                  </Sidebar.MenuLink>
                </Sidebar.MenuItem>
              )}
            </For>
          </Sidebar.Menu>
        </Sidebar.Group>
        <Sidebar.Group label="People and agents" collapsible>
          <Sidebar.Menu>
            <For each={props.workspace.people}>
              {(person) => (
                <Sidebar.MenuItem>
                  <Sidebar.MenuLink
                    href="#"
                    icon={<Avatar name={person.name} presence={person.presence} size="sm" />}
                    onClick={(event) => event.preventDefault()}
                  >
                    {person.name}
                  </Sidebar.MenuLink>
                </Sidebar.MenuItem>
              )}
            </For>
          </Sidebar.Menu>
        </Sidebar.Group>
      </Sidebar.Content>
    </Sidebar.Root>
  );
}

function Channel(props: { workspace: Workspace; thread?: string | undefined }) {
  const [entries, setEntries] = createSignal(untrack(() => props.workspace.entries));
  const channel = () => props.workspace.channels[0];
  const [openThread, setOpenThread] = createSignal(untrack(() => props.thread));
  const [loading, setLoading] = createSignal(false);
  const [typing, setTyping] = createSignal<readonly string[]>(
    untrack(() => (props.workspace.hasOlder ? ["Grace Lin"] : [])),
  );
  const [announce, setAnnounce] = createSignal(true);
  const [jumpTo, setJumpTo] = createSignal<string>();
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const later = (delay: number, run: () => void) => {
    const timer = setTimeout(() => {
      timers.delete(timer);
      run();
    }, delay);
    timers.add(timer);
  };
  onCleanup(() => timers.forEach(clearTimeout));
  const thread = () => entries().find(({ id }) => id === openThread());
  const change = (id: string, next: (entry: Entry) => Entry) =>
    setEntries((all) => all.map((entry) => (entry.id === id ? next(entry) : entry)));
  const [pages, setPages] = createSignal(1);
  let sent = 0;
  const loadOlder = () => {
    const page = pages();
    setLoading(true);
    later(600, () => {
      setEntries((all) => [...older(page), ...all]);
      setPages(page + 1);
      setLoading(false);
    });
  };
  const write = (text: string): Entry => ({
    id: `sent-${(sent += 1)}`,
    author: "You",
    time: Date.now(),
    text,
  });
  const send = (text: string) => {
    const entry = write(text);
    setEntries((all) => [...all, entry]);
    setJumpTo(entry.id);
    later(800, () => {
      change(entry.id, (current) => ({
        ...current,
        reactions: [{ emoji: "👀", label: "Seen", by: ["Release agent"] }],
      }));
      setTyping(["Release agent"]);
    });
    later(2600, () => {
      setTyping([]);
      change(entry.id, (current) => ({
        ...current,
        replies: [{ ...write("I have added this to the launch notes."), author: "Release agent" }],
      }));
    });
  };
  const reply = (text: string) =>
    change(openThread()!, (entry) => ({
      ...entry,
      replies: [...(entry.replies ?? []), write(text)],
    }));
  return (
    <SplitView.Root
      open={thread() !== undefined}
      style={{
        "block-size": "100dvh",
        "--culmen-split-view-list-size": "calc(100% - 24rem)",
      }}
    >
      <SplitView.List>
        <div style={pane}>
          <header style={bar}>
            <Sidebar.Trigger />
            <h1 style={{ ...title, flex: 1 }}># {channel()}</h1>
            <AvatarGroup
              aria-label={`People in ${channel()}`}
              size="sm"
              people={props.workspace.people}
              total={props.workspace.members}
            />
            <IconButton
              icon={announce() ? notificationIcon : notificationOffIcon}
              aria-label="Announce new messages"
              aria-pressed={announce() ? "true" : "false"}
              onClick={() => setAnnounce((on) => !on)}
            />
          </header>
          <MessageFeed
            aria-label={`Messages in ${channel()}`}
            style={dense}
            items={entries()}
            itemKey={(entry) => entry.id}
            time={(entry) => entry.time}
            describe={describe}
            announce={announce()}
            unreadFrom="support"
            jumpTo={jumpTo()}
            onJump={() => setJumpTo(undefined)}
            status={loading() ? "running" : "done"}
            onStartReached={props.workspace.hasOlder && pages() < 5 ? loadOlder : undefined}
          >
            {(entry, before) => (
              <EntryMessage
                entry={entry()}
                before={before()}
                onReact={(reaction) => change(entry().id, (current) => reactTo(current, reaction))}
                onOpenThread={() => setOpenThread(entry().id)}
              />
            )}
          </MessageFeed>
          <div style={{ padding: "0 1rem 0.75rem" }}>
            <TypingIndicator names={typing()} />
            <PromptEditor
              aria-label={`Message ${channel()}`}
              placeholder={`Message #${channel()}`}
              mentions={options}
              formatting
              emoji
              onAttach={() => {}}
              onSubmit={(_, text) => send(text)}
            />
          </div>
        </div>
      </SplitView.List>
      <Show when={thread() !== undefined}>
        <SplitView.Detail>
          <Thread
            entry={() => thread()!}
            onClose={() => setOpenThread(undefined)}
            onReply={reply}
            onReact={(id, reaction) =>
              change(openThread()!, (entry) =>
                entry.id === id
                  ? reactTo(entry, reaction)
                  : {
                      ...entry,
                      replies: entry.replies!.map((each) =>
                        each.id === id ? reactTo(each, reaction) : each,
                      ),
                    },
              )
            }
          />
        </SplitView.Detail>
      </Show>
    </SplitView.Root>
  );
}

function Thread(props: {
  entry: Accessor<Entry>;
  onClose: () => void;
  onReply: (text: string) => void;
  onReact: (id: string, reaction: ReactionChange) => void;
}) {
  return (
    <section aria-label="Thread" style={pane}>
      <header style={bar}>
        <h2 style={{ ...title, flex: 1 }}>Thread</h2>
        <IconButton icon={closeIcon} aria-label="Close the thread" onClick={props.onClose} />
      </header>
      <MessageFeed
        aria-label="Messages in the thread"
        style={dense}
        items={[props.entry(), ...(props.entry().replies ?? [])]}
        itemKey={(entry) => entry.id}
        describe={describe}
      >
        {(entry, before) => (
          <EntryMessage
            entry={entry()}
            before={before()}
            onReact={(reaction) => props.onReact(entry().id, reaction)}
          />
        )}
      </MessageFeed>
      <div style={{ padding: "0 1rem 0.75rem" }}>
        <PromptEditor
          aria-label="Reply in the thread"
          placeholder="Reply"
          mentions={options}
          onSubmit={(_, text) => props.onReply(text)}
        />
      </div>
    </section>
  );
}

function TeamChat(props: { thread?: string }) {
  const [workspace, setWorkspace] = createSignal<Workspace>(workspaces[0]);
  return (
    <Sidebar.Provider>
      <Channels
        workspace={workspace()}
        onWorkspaceChange={(value) =>
          setWorkspace(workspaces.find((entry) => entry.value === value)!)
        }
      />
      <Sidebar.Inset>
        <Show when={workspace()} keyed>
          {(open) => (
            <Channel workspace={open} thread={open === workspaces[0] ? props.thread : undefined} />
          )}
        </Show>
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
