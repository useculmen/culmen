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
import "@culmen/css/sidebar.css";
import "@culmen/css/text-area.css";
import "@culmen/css/toast.css";
import "@culmen/css/toolbar.css";
import "@culmen/css/tooltip.css";
import "@culmen/css/visually-hidden.css";
import { useShortcut } from "@ui-sdk/solid/shortcuts";
import { urlText } from "@culmen/core/url-state";
import { createMemo, createSignal, For, onCleanup, Show, untrack } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { AppShell } from "../app-shell/app-shell.tsx";
import { Avatar } from "../avatar/avatar.tsx";
import { Button } from "../button/button.tsx";
import { Dialog } from "../dialog/dialog.tsx";
import { Empty } from "../empty/empty.tsx";
import { Icon } from "../icon/icon.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { InputGroup } from "../input-group/input-group.tsx";
import { Kbd } from "../kbd/kbd.tsx";
import { SplitView } from "../split-view/split-view.tsx";
import { LinkList } from "../link-list/link-list.tsx";
import { ShortcutList } from "../shortcut-list/shortcut-list.tsx";
import { LiveRegion } from "../live-region/live-region.tsx";
import { Sidebar } from "../sidebar/sidebar.tsx";
import { TextArea } from "../text-area/text-area.tsx";
import { createToaster, Toaster, undoAction } from "../toast/toast.tsx";
import { Toolbar } from "../toolbar/toolbar.tsx";
import { createUrlState } from "../url-state/url-state.ts";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";
import { withIcons } from "../story-support/icons.tsx";
import { clearHash, hashLink, hashUrl } from "./hash-url.ts";

const folders = [
  { value: "inbox", label: "Inbox", icon: "inbox" },
  { value: "archive", label: "Archive", icon: "archive" },
] as const;

type Folder = (typeof folders)[number]["value"];

interface Conversation {
  id: string;
  from: string;
  subject: string;
  time: string;
  folder: Folder;
  unread: boolean;
  body: string[];
}

const conversations: Conversation[] = [
  {
    id: "launch-date",
    from: "Grace Lin",
    subject: "Launch date for the retry fix",
    time: "09:12",
    folder: "inbox",
    unread: true,
    body: [
      "The retry fix passed review this morning. Can we ship it on Thursday with the settings page, or should it go out alone today?",
      "Support has eleven open tickets that it would close.",
    ],
  },
  {
    id: "invoice",
    from: "Omar Haddad",
    subject: "Invoice 2041 is ready",
    time: "08:40",
    folder: "inbox",
    unread: true,
    body: ["The March invoice is attached. It is due on the 30th."],
  },
  {
    id: "review",
    from: "Lena Fischer",
    subject: "Review request: sidebar focus",
    time: "Yesterday",
    folder: "inbox",
    unread: false,
    body: ["I moved focus to the trigger when the sidebar collapses. Could you take a look?"],
  },
  {
    id: "offsite",
    from: "Ada Okafor",
    subject: "Offsite agenda",
    time: "Monday",
    folder: "inbox",
    unread: false,
    body: ["Here is the draft agenda for the offsite. Add topics by Friday."],
  },
  {
    id: "welcome",
    from: "Culmen",
    subject: "Welcome to the workspace",
    time: "Mar 2",
    folder: "archive",
    unread: false,
    body: ["Your workspace is ready. Invite your team to get started."],
  },
];

interface Place {
  folder: Folder;
  conversation: string | null;
  query: string;
}

const initials = (name: string) =>
  name
    .split(" ")
    .map((word) => word[0])
    .join("");

const rowId = (id: string) => `conversation-${id}`;

const muted = { color: "var(--culmen-color-fg-muted)" };

const border = "1px solid var(--culmen-color-border-default)";

const clip = { overflow: "hidden", "text-overflow": "ellipsis", "white-space": "nowrap" } as const;

function Inbox(props: { initial?: Partial<Place>; inlineSize?: string }) {
  const source = { source: hashUrl };
  const initial = untrack(() => props.initial ?? {});
  const [folderParam] = createUrlState("folder", urlText(initial.folder ?? "inbox"), source);
  const [openId, setOpenId] = createUrlState(
    "conversation",
    urlText(initial.conversation ?? null),
    source,
  );
  const [queryParam, setQuery] = createUrlState("q", urlText(initial.query ?? ""), source);
  const [mail, setMail] = createSignal(conversations);
  const [drafts, setDrafts] = createSignal<Record<string, string>>({});
  const [help, setHelp] = createSignal(false);
  const [said, setSaid] = createSignal("");
  const toaster = createToaster();
  let search: HTMLDivElement | undefined;
  let reply: HTMLFormElement | undefined;

  const query = () => queryParam() ?? "";
  const link = (next: Partial<Record<"folder" | "conversation" | "q", string | null>>) =>
    hashLink({ folder: folder(), conversation: openId(), q: query(), ...next });

  onCleanup(clearHash);

  const folder = (): Folder =>
    folders.find((entry) => entry.value === folderParam())?.value ?? "inbox";
  const typed = createMemo(() => query().trim().toLowerCase());
  const shown = createMemo(() =>
    mail().filter(
      (entry) =>
        entry.folder === folder() &&
        (entry.subject.toLowerCase().includes(typed()) ||
          entry.from.toLowerCase().includes(typed())),
    ),
  );
  const open = createMemo(() => mail().find((entry) => entry.id === openId()));
  const unread = () => mail().filter((entry) => entry.folder === "inbox" && entry.unread).length;

  const patch = (id: string, change: Partial<Conversation>) =>
    setMail((list) => list.map((entry) => (entry.id === id ? { ...entry, ...change } : entry)));

  const show = (id: string | null) => {
    setOpenId(id);
    if (id === null) return;
    patch(id, { unread: false });
    queueMicrotask(() => document.getElementById(rowId(id))?.focus());
  };

  const move = (step: number) => {
    const list = shown();
    if (list.length === 0) return;
    const at = list.findIndex((entry) => entry.id === openId());
    show(list[Math.min(Math.max(at + step, 0), list.length - 1)]!.id);
  };

  const file = (target: Folder) => {
    const current = open();
    if (current === undefined || current.folder === target) return;
    const list = shown();
    const at = list.findIndex((entry) => entry.id === current.id);
    const next = list[at + 1] ?? list[at - 1];
    const origin = current.folder;
    patch(current.id, { folder: target });
    show(next?.id ?? null);
    setSaid(`${current.subject} moved to ${target}`);
    toaster.success(target === "archive" ? "Conversation archived" : "Moved to the inbox", {
      description: current.subject,
      action: undoAction({ label: "Undo", onAction: () => patch(current.id, { folder: origin }) }),
    });
  };

  const markUnread = () => {
    const current = open();
    if (current === undefined) return;
    setOpenId(null);
    patch(current.id, { unread: true });
    setSaid(`${current.subject} marked unread`);
    queueMicrotask(() => document.getElementById(rowId(current.id))?.focus());
  };

  const reading = () => open() !== undefined;

  useShortcut("j", () => move(1), { repeat: true, description: "Open the next conversation" });
  useShortcut("k", () => move(-1), {
    repeat: true,
    description: "Open the previous conversation",
  });
  useShortcut("e", () => file("archive"), {
    when: reading,
    description: "Archive the conversation",
  });
  useShortcut("u", markUnread, { when: reading, description: "Mark as unread" });
  useShortcut("r", () => reply?.querySelector("textarea")?.focus(), {
    when: reading,
    description: "Reply",
  });
  useShortcut("/", () => search?.querySelector("input")?.focus(), { description: "Search mail" });
  useShortcut("?", () => setHelp(true), { description: "Show keyboard shortcuts" });
  useShortcut(
    "escape",
    () => {
      const closed = openId();
      setOpenId(null);
      if (closed !== null) document.getElementById(rowId(closed))?.focus();
    },
    { when: reading, description: "Close the conversation" },
  );

  return (
    <AppShell.Root>
      <Sidebar.Provider
        style={{
          "--culmen-sidebar-height": "45.5rem",
          "inline-size": props.inlineSize ?? "78rem",
          "font-family": "var(--culmen-font-family-text)",
          color: "var(--culmen-color-fg-default)",
        }}
      >
        <Sidebar.Root collapsible="icon">
          <Sidebar.Header>
            <strong style={{ padding: "0.25rem 0.5rem" }}>Mail</strong>
          </Sidebar.Header>
          <Sidebar.Content>
            <Sidebar.Group label="Folders">
              <Sidebar.Menu>
                <For each={folders}>
                  {(entry) => (
                    <Sidebar.MenuItem>
                      <Sidebar.MenuLink
                        href={hashLink({ folder: entry.value })}
                        current={folder() === entry.value}
                        icon={<Icon icon={entry.icon} decorative />}
                        {...(entry.value === "inbox" && unread() > 0
                          ? {
                              badge: (
                                <>
                                  {unread()}
                                  <VisuallyHidden> unread</VisuallyHidden>
                                </>
                              ),
                            }
                          : {})}
                      >
                        {entry.label}
                      </Sidebar.MenuLink>
                    </Sidebar.MenuItem>
                  )}
                </For>
              </Sidebar.Menu>
            </Sidebar.Group>
          </Sidebar.Content>
          <Sidebar.Rail />
        </Sidebar.Root>
        <Sidebar.Inset id="main" tabindex="-1">
          <SplitView.Root open={open() !== undefined} style={{ "block-size": "45.5rem" }}>
            <SplitView.List>
              <section
                aria-labelledby="folder-title"
                style={{
                  display: "grid",
                  "grid-template-rows": "auto auto minmax(0, 1fr)",
                  "block-size": "100%",
                }}
              >
                <header
                  style={{
                    display: "flex",
                    "align-items": "center",
                    gap: "0.5rem",
                    padding: "0.5rem 1rem",
                  }}
                >
                  <Sidebar.Trigger />
                  <h1
                    id="folder-title"
                    style={{ margin: 0, flex: 1, "font-size": "var(--culmen-font-size-400)" }}
                  >
                    {folders.find((entry) => entry.value === folder())?.label}
                  </h1>
                  <IconButton
                    icon="help"
                    size="sm"
                    aria-label="Keyboard shortcuts"
                    aria-keyshortcuts="?"
                    onClick={() => setHelp(true)}
                  />
                </header>
                <div
                  ref={search}
                  style={{
                    "margin-block-start": "calc(-1 * var(--culmen-space-1-5))",
                    padding: "0 1rem 0.5rem",
                  }}
                >
                  <InputGroup
                    label={<VisuallyHidden>Search mail</VisuallyHidden>}
                    start={<Icon icon="search" decorative />}
                    type="search"
                    placeholder="Search by sender or subject"
                    aria-keyshortcuts="/"
                    value={query()}
                    onValueChange={setQuery}
                  />
                </div>
                <Show
                  when={shown().length > 0}
                  fallback={<p style={{ ...muted, padding: "0 1rem" }}>No conversations here.</p>}
                >
                  <LinkList.Root style={{ padding: "0 0.5rem", overflow: "auto" }}>
                    <For each={shown()} keyed={(entry) => entry.id}>
                      {(entry) => (
                        <LinkList.Item
                          id={rowId(entry().id)}
                          href={link({ conversation: entry().id })}
                          current={openId() === entry().id}
                          onClick={() => patch(entry().id, { unread: false })}
                          style={{
                            display: "grid",
                            "grid-template-columns": "0.5rem minmax(0, 1fr) auto",
                            "align-items": "center",
                            gap: "0.125rem 0.5rem",
                          }}
                        >
                          <span
                            aria-hidden="true"
                            style={{
                              "inline-size": "0.5rem",
                              "block-size": "0.5rem",
                              "border-radius": "50%",
                              background: entry().unread
                                ? "var(--culmen-color-accent-bg)"
                                : "transparent",
                            }}
                          />
                          <span
                            style={{
                              ...clip,
                              "font-weight": entry().unread
                                ? "var(--culmen-font-weight-semibold)"
                                : "var(--culmen-font-weight-regular)",
                            }}
                          >
                            <Show when={entry().unread}>
                              <VisuallyHidden>Unread. </VisuallyHidden>
                            </Show>
                            {entry().from}
                          </span>
                          <span style={{ ...muted, "font-size": "var(--culmen-font-size-200)" }}>
                            {entry().time}
                          </span>
                          <span style={{ ...clip, "grid-column": "2 / 4" }}>{entry().subject}</span>
                          <span
                            style={{
                              ...clip,
                              ...muted,
                              "grid-column": "2 / 4",
                              "font-size": "var(--culmen-font-size-200)",
                            }}
                          >
                            {entry().body[0]}
                          </span>
                        </LinkList.Item>
                      )}
                    </For>
                  </LinkList.Root>
                </Show>
              </section>
            </SplitView.List>
            <SplitView.Detail>
              <Show
                when={open()}
                fallback={
                  <div style={{ display: "grid", "place-items": "center", "block-size": "100%" }}>
                    <Empty.Root>
                      <Empty.Title level={2}>No conversation open</Empty.Title>
                      <Empty.Description>
                        Pick one from the list, or press <Kbd>J</Kbd> to open the first.
                      </Empty.Description>
                    </Empty.Root>
                  </div>
                }
              >
                {(current) => (
                  <article
                    aria-labelledby="conversation-title"
                    style={{
                      display: "grid",
                      "grid-template-rows": "auto minmax(0, 1fr) auto",
                      "block-size": "100%",
                    }}
                  >
                    <header style={{ padding: "0.5rem 1rem", "border-block-end": border }}>
                      <Toolbar.Root aria-label="Conversation actions">
                        <Show
                          when={current().folder === "inbox"}
                          fallback={
                            <Toolbar.Button variant="ghost" onClick={() => file("inbox")}>
                              <Icon icon="inbox" class="culmen-button__icon" decorative />
                              <span class="culmen-button__label">Move to inbox</span>
                            </Toolbar.Button>
                          }
                        >
                          <Toolbar.Button
                            variant="ghost"
                            aria-keyshortcuts="E"
                            onClick={() => file("archive")}
                          >
                            <Icon icon="archive" class="culmen-button__icon" decorative />
                            <span class="culmen-button__label">Archive</span>
                          </Toolbar.Button>
                        </Show>
                        <Toolbar.Button variant="ghost" aria-keyshortcuts="U" onClick={markUnread}>
                          <Icon icon="mail" class="culmen-button__icon" decorative />
                          <span class="culmen-button__label">Mark unread</span>
                        </Toolbar.Button>
                        <Toolbar.Separator />
                        <Toolbar.Button
                          variant="ghost"
                          class="culmen-icon-button"
                          aria-label="Close"
                          aria-keyshortcuts="Escape"
                          onClick={() => setOpenId(null)}
                        >
                          <Icon icon="close" size="sm" decorative />
                        </Toolbar.Button>
                      </Toolbar.Root>
                    </header>
                    <div
                      tabindex="0"
                      role="region"
                      aria-labelledby="conversation-title"
                      style={{ padding: "1.25rem 1.5rem", overflow: "auto" }}
                    >
                      <h2
                        id="conversation-title"
                        style={{ margin: "0 0 1rem", "font-size": "var(--culmen-font-size-500)" }}
                      >
                        {current().subject}
                      </h2>
                      <div style={{ display: "flex", gap: "0.75rem", "align-items": "center" }}>
                        <Avatar.Root>
                          <Avatar.Fallback>{initials(current().from)}</Avatar.Fallback>
                        </Avatar.Root>
                        <div>
                          <strong>{current().from}</strong>
                          <div style={muted}>{current().time}</div>
                        </div>
                      </div>
                      <For each={current().body}>{(paragraph) => <p>{paragraph}</p>}</For>
                    </div>
                    <form
                      ref={reply}
                      style={{
                        display: "grid",
                        gap: "0.5rem",
                        "justify-items": "end",
                        padding: "1rem 1.5rem",
                        "border-block-start": border,
                      }}
                      onSubmit={(event) => {
                        event.preventDefault();
                        if (!drafts()[current().id]?.trim()) return;
                        setDrafts((all) => ({ ...all, [current().id]: "" }));
                        toaster.success("Reply sent", { description: current().subject });
                      }}
                    >
                      <div style={{ "inline-size": "100%" }}>
                        <TextArea
                          label={`Reply to ${current().from}`}
                          name="reply"
                          rows={3}
                          aria-keyshortcuts="R"
                          submitShortcut="mod+enter"
                          value={drafts()[current().id] ?? ""}
                          onValueChange={(text) =>
                            setDrafts((all) => ({ ...all, [current().id]: text }))
                          }
                        />
                      </div>
                      <Button type="submit" startIcon="send">
                        Send reply
                      </Button>
                    </form>
                  </article>
                )}
              </Show>
            </SplitView.Detail>
          </SplitView.Root>
          <LiveRegion>{said()}</LiveRegion>
        </Sidebar.Inset>
        <Toaster toaster={toaster} />
        <Dialog.Root open={help()} onOpenChange={setHelp}>
          <Dialog.Content size="sm">
            <Dialog.Title>Keyboard shortcuts</Dialog.Title>
            <Dialog.Description>They pause while you type in a field.</Dialog.Description>
            <Show when={help()}>
              <ShortcutList />
            </Show>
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
  title: "Blocks/Inbox",
  decorators: [withIcons],
  parameters: {
    screenshot: { width: 1280, height: 760 },
    layout: "fullscreen",
    docs: { story: { height: "48rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const InboxReading: Story = {
  render: () => <Inbox initial={{ conversation: "launch-date" }} />,
};

export const InboxNothingOpen: Story = { render: () => <Inbox /> };

export const InboxSearch: Story = {
  render: () => <Inbox initial={{ query: "review" }} />,
};

const phone = {
  screenshot: { width: 392, height: 760 },
  layout: "fullscreen",
  docs: { story: { height: "48rem" } },
};

export const InboxPhoneList: Story = {
  parameters: phone,
  render: () => <Inbox inlineSize="22.5rem" />,
};

export const InboxPhoneReading: Story = {
  parameters: phone,
  render: () => <Inbox inlineSize="22.5rem" initial={{ conversation: "launch-date" }} />,
};
