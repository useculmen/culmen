import "@culmen/css/app-shell.css";
import "@culmen/css/avatar.css";
import "@culmen/css/button.css";
import "@culmen/css/dialog.css";
import "@culmen/css/drawer.css";
import "@culmen/css/empty.css";
import "@culmen/css/field.css";
import "@culmen/css/icon.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/input-group.css";
import "@culmen/css/kbd.css";
import "@culmen/css/split-view.css";
import "@culmen/css/link-list.css";
import "@culmen/css/shortcut-list.css";
import "@culmen/css/live-region.css";
import "@culmen/css/scope-switcher.css";
import "@culmen/css/sidebar.css";
import "@culmen/css/text-area.css";
import "@culmen/css/toast.css";
import "@culmen/css/toolbar.css";
import "@culmen/css/tooltip.css";
import "@culmen/css/visually-hidden.css";
import { urlText } from "@culmen/core/url-state";
import { clearHash, hashLink, hashUrl } from "@culmen/conformance/samples/hash-url";
import {
  accounts,
  conversations,
  folders,
  rowId,
  type Account,
  type Conversation,
  type Folder,
  type Place,
} from "@culmen/conformance/samples/inbox";
import { initials } from "@culmen/conformance/samples/initials";
import { listClosed } from "@culmen/conformance/samples/list-closed";
import { useShortcut } from "@ui-sdk/react/shortcuts";
import { memo, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { AppShell } from "../app-shell/index.ts";
import { Avatar } from "../avatar/index.ts";
import { Button } from "../button/button.tsx";
import { Dialog } from "../dialog/index.ts";
import { Empty } from "../empty/index.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { Icon } from "../icon/icon.tsx";
import { InputGroup } from "../input-group/input-group.tsx";
import { Kbd } from "../kbd/kbd.tsx";
import { LinkList } from "../link-list/index.ts";
import { LiveRegion } from "../live-region/live-region.tsx";
import { ScopeSwitcher } from "../scope-switcher/scope-switcher.tsx";
import { ShortcutList } from "../shortcut-list/shortcut-list.tsx";
import { Sidebar } from "../sidebar/index.ts";
import { SplitView } from "../split-view/index.ts";
import { TextArea } from "../text-area/text-area.tsx";
import { createToaster, Toaster, undoAction } from "../toast/index.ts";
import { Toolbar } from "../toolbar/index.ts";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";
import { createHashStore } from "./hash-store.ts";
import { cached, useScreen } from "./screen-store.ts";

const muted = { color: "var(--culmen-color-fg-muted)" };

const border = "1px solid var(--culmen-color-border-default)";

const clip = { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } as const;

interface InboxState {
  mail: readonly Conversation[];
  drafts: Record<string, string>;
  help: boolean;
  said: string;
}

const createInbox = (initial: Partial<Place>) => {
  const store = createHashStore<InboxState>({
    mail: conversations,
    drafts: {},
    help: false,
    said: "",
  });
  const { get, set } = store;
  const accountParam = store.param("account", urlText("work"));
  const folderParam = store.param("folder", urlText(initial.folder ?? "inbox"));
  const openId = store.param("conversation", urlText(initial.conversation ?? null));
  const queryParam = store.param("q", urlText(initial.query ?? ""));
  const toaster = createToaster();

  const account = (): Account =>
    accounts.find((entry) => entry.value === accountParam.read())?.value ?? "work";
  const folder = (): Folder =>
    folders.find((entry) => entry.value === folderParam.read())?.value ?? "inbox";
  const query = () => queryParam.read() ?? "";

  const receivedBy = cached((mail: readonly Conversation[], owner: Account) =>
    mail.filter((entry) => entry.account === owner),
  );
  const received = () => receivedBy(get().mail, account());
  const find = cached((mail: readonly Conversation[], place: Folder, text: string) =>
    mail.filter(
      (entry) =>
        entry.folder === place &&
        (entry.subject.toLowerCase().includes(text) || entry.from.toLowerCase().includes(text)),
    ),
  );
  const shown = () => find(received(), folder(), query().trim().toLowerCase());
  const open = () => received().find((entry) => entry.id === openId.read());

  const patch = (id: string, change: Partial<Conversation>) =>
    set({ mail: get().mail.map((entry) => (entry.id === id ? { ...entry, ...change } : entry)) });

  const show = (id: string | null) => {
    openId.write(id);
    if (id === null) return;
    patch(id, { unread: false });
    queueMicrotask(() => document.getElementById(rowId(id))?.focus());
  };

  return {
    ...store,
    toaster,
    openId,
    queryParam,
    account,
    folder,
    query,
    shown,
    open,
    unread: () => received().filter((entry) => entry.folder === "inbox" && entry.unread).length,
    openAccount: (next: string) =>
      hashUrl.write(hashLink({ account: next, folder: folder() }).slice(1), "push"),
    markRead: (id: string) => patch(id, { unread: false }),
    move: (step: number) => {
      const list = shown();
      if (list.length === 0) return;
      const at = list.findIndex((entry) => entry.id === openId.read());
      show(list[Math.min(Math.max(at + step, 0), list.length - 1)]!.id);
    },
    file: (target: Folder) => {
      const current = open();
      if (current === undefined || current.folder === target) return;
      const list = shown();
      const at = list.findIndex((entry) => entry.id === current.id);
      const next = list[at + 1] ?? list[at - 1];
      const origin = current.folder;
      patch(current.id, { folder: target });
      show(next?.id ?? null);
      set({ said: `${current.subject} moved to ${target}` });
      toaster.success(target === "archive" ? "Conversation archived" : "Moved to the inbox", {
        description: current.subject,
        action: undoAction({
          label: "Undo",
          onAction: () => patch(current.id, { folder: origin }),
        }),
      });
    },
    markUnread: () => {
      const current = open();
      if (current === undefined) return;
      openId.write(null);
      patch(current.id, { unread: true });
      set({ said: `${current.subject} marked unread` });
      queueMicrotask(() => document.getElementById(rowId(current.id))?.focus());
    },
    close: () => {
      const closed = openId.read();
      openId.write(null);
      if (closed !== null) document.getElementById(rowId(closed))?.focus();
    },
    draft: (id: string, text: string) => set({ drafts: { ...get().drafts, [id]: text } }),
    send: ({ id, subject }: Conversation) => {
      if (!get().drafts[id]?.trim()) return;
      set({ drafts: { ...get().drafts, [id]: "" } });
      toaster.success("Reply sent", { description: subject });
    },
  };
};

interface InboxPart {
  inbox: ReturnType<typeof createInbox>;
}

interface InboxShortcutsProps extends InboxPart {
  search: RefObject<HTMLElement | null>;
  reader: RefObject<HTMLElement | null>;
}

function InboxShortcuts({ inbox, search, reader }: InboxShortcutsProps) {
  const reading = () => inbox.open() !== undefined && listClosed();
  useShortcut("j", () => inbox.move(1), {
    repeat: true,
    when: listClosed,
    description: "Open the next conversation",
  });
  useShortcut("k", () => inbox.move(-1), {
    repeat: true,
    when: listClosed,
    description: "Open the previous conversation",
  });
  useShortcut("e", () => inbox.file("archive"), {
    when: reading,
    description: "Archive the conversation",
  });
  useShortcut("u", inbox.markUnread, { when: reading, description: "Mark as unread" });
  useShortcut("r", () => reader.current?.querySelector("textarea")?.focus(), {
    when: reading,
    description: "Reply",
  });
  useShortcut("/", () => search.current?.querySelector("input")?.focus(), {
    when: listClosed,
    description: "Search mail",
  });
  useShortcut("?", () => inbox.set({ help: true }), {
    when: listClosed,
    description: "Show keyboard shortcuts",
  });
  useShortcut("escape", inbox.close, { when: reading, description: "Close the conversation" });
  return null;
}

function AccountSwitcher({ inbox }: InboxPart) {
  const account = useScreen(inbox, inbox.account);
  return (
    <ScopeSwitcher
      size="lg"
      label="Account"
      scopes={accounts}
      value={account}
      onValueChange={inbox.openAccount}
    />
  );
}

function FolderLinks({ inbox }: InboxPart) {
  const account = useScreen(inbox, inbox.account);
  const folder = useScreen(inbox, inbox.folder);
  const unread = useScreen(inbox, inbox.unread);
  return (
    <Sidebar.Menu>
      {folders.map((entry) => (
        <Sidebar.MenuItem key={entry.value}>
          <Sidebar.MenuLink
            href={hashLink({ account, folder: entry.value })}
            current={folder === entry.value}
            icon={<Icon icon={entry.icon} decorative />}
            badge={
              entry.value === "inbox" && unread > 0 ? (
                <>
                  {unread}
                  <VisuallyHidden> unread</VisuallyHidden>
                </>
              ) : undefined
            }
          >
            {entry.label}
          </Sidebar.MenuLink>
        </Sidebar.MenuItem>
      ))}
    </Sidebar.Menu>
  );
}

function FolderTitle({ inbox }: InboxPart) {
  const folder = useScreen(inbox, inbox.folder);
  return (
    <h1 id="folder-title" style={{ margin: 0, flex: 1, fontSize: "var(--culmen-font-size-400)" }}>
      {folders.find((entry) => entry.value === folder)?.label}
    </h1>
  );
}

function SearchField({ inbox }: InboxPart) {
  const query = useScreen(inbox, inbox.query);
  return (
    <InputGroup
      label={<VisuallyHidden>Search mail</VisuallyHidden>}
      start={<Icon icon="search" decorative />}
      type="search"
      placeholder="Search by sender or subject"
      aria-keyshortcuts="/"
      value={query}
      onValueChange={(next) => inbox.queryParam.write(next)}
    />
  );
}

interface ConversationRowProps extends InboxPart {
  entry: Conversation;
  href: string;
  isOpen: boolean;
}

const ConversationRow = memo(function ConversationRow({
  inbox,
  entry: { id, unread, from, time, subject, body },
  href,
  isOpen,
}: ConversationRowProps) {
  return (
    <LinkList.Item
      id={rowId(id)}
      href={href}
      current={isOpen}
      onClick={() => inbox.markRead(id)}
      style={{
        display: "grid",
        gridTemplateColumns: "0.5rem minmax(0, 1fr) auto",
        alignItems: "center",
        gap: "0.125rem 0.5rem",
      }}
    >
      <span
        aria-hidden="true"
        style={{
          inlineSize: "0.5rem",
          blockSize: "0.5rem",
          borderRadius: "50%",
          background: unread ? "var(--culmen-color-accent-border)" : "transparent",
        }}
      />
      <span
        style={{
          ...clip,
          fontWeight: unread
            ? "var(--culmen-font-weight-semibold)"
            : "var(--culmen-font-weight-regular)",
        }}
      >
        {unread && <VisuallyHidden>Unread. </VisuallyHidden>}
        {from}
      </span>
      <span style={{ ...muted, fontSize: "var(--culmen-font-size-200)" }}>{time}</span>
      <span style={{ ...clip, gridColumn: "2 / 4" }}>{subject}</span>
      <span
        style={{
          ...clip,
          ...muted,
          gridColumn: "2 / 4",
          fontSize: "var(--culmen-font-size-200)",
        }}
      >
        {body[0]}
      </span>
    </LinkList.Item>
  );
});

function ConversationList({ inbox }: InboxPart) {
  const shown = useScreen(inbox, inbox.shown);
  const account = useScreen(inbox, inbox.account);
  const folder = useScreen(inbox, inbox.folder);
  const query = useScreen(inbox, inbox.query);
  const openId = useScreen(inbox, inbox.openId.read);
  if (shown.length === 0)
    return <p style={{ ...muted, padding: "0 1rem" }}>No conversations here.</p>;
  return (
    <LinkList.Root style={{ padding: "0 0.5rem", overflow: "auto" }}>
      <>
        {shown.map((entry) => (
          <ConversationRow
            key={entry.id}
            inbox={inbox}
            entry={entry}
            href={hashLink({ account, folder, conversation: entry.id, q: query })}
            isOpen={openId === entry.id}
          />
        ))}
      </>
    </LinkList.Root>
  );
}

function Panes({ inbox, children }: InboxPart & { children: ReactNode }) {
  const isOpen = useScreen(inbox, () => inbox.open() !== undefined);
  return (
    <SplitView.Root open={isOpen} style={{ blockSize: "100dvh" }}>
      {children}
    </SplitView.Root>
  );
}

function ConversationActions({ inbox, folder }: InboxPart & { folder: Folder }) {
  return (
    <Toolbar.Root aria-label="Conversation actions">
      {folder === "inbox" ? (
        <Toolbar.Button
          key="archive"
          variant="ghost"
          aria-keyshortcuts="E"
          onClick={() => inbox.file("archive")}
        >
          <Icon icon="archive" className="culmen-button__icon" decorative />
          <span className="culmen-button__label">Archive</span>
        </Toolbar.Button>
      ) : (
        <Toolbar.Button key="inbox" variant="ghost" onClick={() => inbox.file("inbox")}>
          <Icon icon="inbox" className="culmen-button__icon" decorative />
          <span className="culmen-button__label">Move to inbox</span>
        </Toolbar.Button>
      )}
      <Toolbar.Button variant="ghost" aria-keyshortcuts="U" onClick={inbox.markUnread}>
        <Icon icon="mail" className="culmen-button__icon" decorative />
        <span className="culmen-button__label">Mark unread</span>
      </Toolbar.Button>
      <Toolbar.Separator />
      <Toolbar.Button
        variant="ghost"
        className="culmen-icon-button"
        aria-label="Close"
        aria-keyshortcuts="Escape"
        onClick={() => inbox.openId.write(null)}
      >
        <Icon icon="close" size="sm" decorative />
      </Toolbar.Button>
    </Toolbar.Root>
  );
}

function ReplyForm({ inbox, conversation }: InboxPart & { conversation: Conversation }) {
  const { id, from } = conversation;
  const draft = useScreen(inbox, () => inbox.get().drafts[id] ?? "");
  return (
    <form
      style={{
        display: "grid",
        gap: "0.5rem",
        justifyItems: "end",
        padding: "1rem 1.5rem",
        borderBlockStart: border,
      }}
      onSubmit={(event) => {
        event.preventDefault();
        inbox.send(conversation);
      }}
    >
      <div style={{ inlineSize: "100%" }}>
        <TextArea
          label={`Reply to ${from}`}
          name="reply"
          rows={3}
          aria-keyshortcuts="R"
          submitShortcut="mod+enter"
          value={draft}
          onValueChange={(text) => inbox.draft(id, text)}
        />
      </div>
      <Button type="submit" startIcon="send">
        Send reply
      </Button>
    </form>
  );
}

function NothingOpen() {
  return (
    <div style={{ display: "grid", placeItems: "center", blockSize: "100%" }}>
      <Empty.Root>
        <Empty.Title level={2}>No conversation open</Empty.Title>
        <Empty.Description>
          Pick one from the list, or press <Kbd>J</Kbd> to open the first.
        </Empty.Description>
      </Empty.Root>
    </div>
  );
}

function Reader({ inbox, ref }: InboxPart & { ref: RefObject<HTMLElement | null> }) {
  const current = useScreen(inbox, inbox.open);
  if (!current) return <NothingOpen />;
  return (
    <article
      ref={ref}
      aria-labelledby="conversation-title"
      style={{
        display: "grid",
        gridTemplateRows: "auto minmax(0, 1fr) auto",
        gridTemplateColumns: "minmax(0, 1fr)",
        blockSize: "100%",
      }}
    >
      <header style={{ padding: "0.5rem 1rem", borderBlockEnd: border }}>
        <ConversationActions inbox={inbox} folder={current.folder} />
      </header>
      <div
        tabIndex={0}
        role="region"
        aria-labelledby="conversation-title"
        style={{ padding: "1.25rem 1.5rem", overflow: "auto" }}
      >
        <h2
          id="conversation-title"
          style={{ margin: "0 0 1rem", fontSize: "var(--culmen-font-size-500)" }}
        >
          {current.subject}
        </h2>
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
          <Avatar.Root>
            <Avatar.Fallback>{initials(current.from)}</Avatar.Fallback>
          </Avatar.Root>
          <div>
            <strong>{current.from}</strong>
            <div style={muted}>{current.time}</div>
          </div>
        </div>
        {current.body.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
      <ReplyForm inbox={inbox} conversation={current} />
    </article>
  );
}

function Announcement({ inbox }: InboxPart) {
  return <LiveRegion>{useScreen(inbox, () => inbox.get().said)}</LiveRegion>;
}

function Help({ inbox }: InboxPart) {
  const open = useScreen(inbox, () => inbox.get().help);
  return (
    <Dialog.Root open={open} onOpenChange={(help) => inbox.set({ help })}>
      <Dialog.Content size="sm">
        <Dialog.Title>Keyboard shortcuts</Dialog.Title>
        <Dialog.Description>They pause while you type in a field.</Dialog.Description>
        <Dialog.Body>{open && <ShortcutList />}</Dialog.Body>
        <Dialog.Actions>
          <Dialog.Close>Done</Dialog.Close>
        </Dialog.Actions>
      </Dialog.Content>
    </Dialog.Root>
  );
}

function Inbox({ initial = {} }: { initial?: Partial<Place> }) {
  const [inbox] = useState(() => createInbox(initial));
  const search = useRef<HTMLDivElement>(null);
  const reader = useRef<HTMLElement>(null);
  useEffect(() => clearHash, []);

  return (
    <AppShell.Root>
      <InboxShortcuts inbox={inbox} search={search} reader={reader} />
      <Sidebar.Provider
        style={{
          fontFamily: "var(--culmen-font-family-text)",
          color: "var(--culmen-color-fg-default)",
        }}
      >
        <Sidebar.Root collapsible="icon">
          <Sidebar.Header>
            <AccountSwitcher inbox={inbox} />
          </Sidebar.Header>
          <Sidebar.Content>
            <Sidebar.Group label="Folders">
              <FolderLinks inbox={inbox} />
            </Sidebar.Group>
          </Sidebar.Content>
          <Sidebar.Rail />
        </Sidebar.Root>
        <Sidebar.Inset id="main" tabIndex={-1}>
          <Panes inbox={inbox}>
            <SplitView.List>
              <section
                aria-labelledby="folder-title"
                style={{
                  display: "grid",
                  gridTemplateRows: "auto auto minmax(0, 1fr)",
                  gridTemplateColumns: "minmax(0, 1fr)",
                  blockSize: "100%",
                }}
              >
                <header
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                    padding: "0.5rem 1rem",
                  }}
                >
                  <Sidebar.Trigger />
                  <FolderTitle inbox={inbox} />
                  <IconButton
                    icon="help"
                    size="sm"
                    aria-label="Keyboard shortcuts"
                    aria-keyshortcuts="?"
                    onClick={() => inbox.set({ help: true })}
                  />
                </header>
                <div ref={search} style={{ padding: "0 1rem 0.5rem" }}>
                  <SearchField inbox={inbox} />
                </div>
                <ConversationList inbox={inbox} />
              </section>
            </SplitView.List>
            <SplitView.Detail>
              <Reader inbox={inbox} ref={reader} />
            </SplitView.Detail>
          </Panes>
          <Announcement inbox={inbox} />
        </Sidebar.Inset>
        <Toaster toaster={inbox.toaster} />
        <Help inbox={inbox} />
      </Sidebar.Provider>
    </AppShell.Root>
  );
}

const meta = {
  title: "Blocks/Inbox",
  parameters: {
    screenshot: { width: 1280, height: 760 },
    layout: "fullscreen",
    docs: { story: { height: "48rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const InboxReading: Story = {
  parameters: { phoneHeight: 896 },
  render: () => <Inbox initial={{ conversation: "launch-date" }} />,
};

export const InboxNothingOpen: Story = {
  parameters: { phoneHeight: 896 },
  render: () => <Inbox />,
};

export const InboxSearch: Story = {
  render: () => <Inbox initial={{ query: "review" }} />,
};
