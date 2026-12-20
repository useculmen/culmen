import "@culmen/css/activity-log.css";
import "@culmen/css/avatar.css";
import "@culmen/css/badge.css";
import "@culmen/css/button.css";
import "@culmen/css/command-palette.css";
import "@culmen/css/dialog.css";
import "@culmen/css/drawer.css";
import "@culmen/css/field.css";
import "@culmen/css/kbd.css";
import "@culmen/css/live-region.css";
import "@culmen/css/native-select.css";
import "@culmen/css/sidebar.css";
import "@culmen/css/text-area.css";
import "@culmen/css/text-field.css";
import "@culmen/css/tooltip.css";
import "@culmen/css/visually-hidden.css";
import { shortcuts, useShortcut, useShortcutHint } from "@ui-sdk/solid/shortcuts";
import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { ActivityLog } from "../activity-log/activity-log.tsx";
import { Avatar } from "../avatar/avatar.tsx";
import { Badge } from "../badge/badge.tsx";
import { Button } from "../button/button.tsx";
import { CommandPalette } from "../command-palette/command-palette.tsx";
import { Dialog } from "../dialog/dialog.tsx";
import { Kbd } from "../kbd/kbd.tsx";
import { LiveRegion } from "../live-region/live-region.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { Sidebar } from "../sidebar/sidebar.tsx";
import { TextArea } from "../text-area/text-area.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";

const statuses = ["In progress", "Todo", "Backlog", "Done"] as const;
const priorities = ["Urgent", "High", "Medium", "Low"] as const;
const people = ["Ada Okafor", "Grace Lin", "Omar Haddad", "Lena Fischer"] as const;

interface Issue {
  id: string;
  title: string;
  status: (typeof statuses)[number];
  priority: (typeof priorities)[number];
  assignee: (typeof people)[number];
  summary: string;
}

const issues: Issue[] = [
  {
    id: "CUL-142",
    title: "Uploads retry forever after a 500",
    status: "In progress",
    priority: "Urgent",
    assignee: "Ada Okafor",
    summary:
      "A failed upload is retried with no limit and no delay. Stop after three attempts, wait longer before each one, and show the error when the last attempt fails.",
  },
  {
    id: "CUL-139",
    title: "Date range picker ignores the minimum stay",
    status: "In progress",
    priority: "High",
    assignee: "Grace Lin",
    summary: "A range shorter than the minimum can still be picked with the keyboard.",
  },
  {
    id: "CUL-137",
    title: "Add retry settings to the workspace page",
    status: "Todo",
    priority: "Medium",
    assignee: "Omar Haddad",
    summary: "Admins need to set how many times a failed upload is retried.",
  },
  {
    id: "CUL-131",
    title: "Sidebar loses focus when it collapses",
    status: "Todo",
    priority: "High",
    assignee: "Lena Fischer",
    summary: "Focus moves to the page body when the sidebar collapses to icons.",
  },
  {
    id: "CUL-128",
    title: "Export the audit log as CSV",
    status: "Backlog",
    priority: "Low",
    assignee: "Omar Haddad",
    summary: "Compliance asked for a monthly export of every admin action.",
  },
  {
    id: "CUL-120",
    title: "Announce toast messages to screen readers",
    status: "Done",
    priority: "Medium",
    assignee: "Ada Okafor",
    summary: "Toasts are now announced politely, and errors assertively.",
  },
];

const views = [
  { value: "active", label: "Active", statuses: ["In progress", "Todo"] },
  { value: "backlog", label: "Backlog", statuses: ["Backlog"] },
  { value: "all", label: "All issues", statuses: [...statuses] },
] as const;

type ViewName = (typeof views)[number]["value"];

interface Location {
  view: ViewName;
  issue: string | null;
  query: string;
}

const home: Location = { view: "active", issue: null, query: "" };

const encode = (location: Location) => {
  const params = new URLSearchParams({ view: location.view });
  if (location.issue !== null) params.set("issue", location.issue);
  if (location.query !== "") params.set("q", location.query);
  return `#${params}`;
};

const decode = (hash: string, fallback: Location): Location => {
  const params = new URLSearchParams(hash.slice(1));
  const view = views.find((entry) => entry.value === params.get("view"));
  return view === undefined
    ? fallback
    : { view: view.value, issue: params.get("issue"), query: params.get("q") ?? "" };
};

const priorityVariant = {
  Urgent: "danger",
  High: "warning",
  Medium: "accent",
  Low: "neutral",
} as const;

const initials = (name: string) =>
  name
    .split(" ")
    .map((word) => word[0])
    .join("");

const rowId = (id: string) => `issue-${id}`;

const muted = { color: "var(--culmen-color-fg-muted)" };

const border = "1px solid var(--culmen-color-border-default)";

const describedShortcuts = () =>
  shortcuts.list().filter((shortcut) => shortcut.description !== undefined);

function Tracker(props: { initial?: Partial<Location> }) {
  const fallback = () => ({ ...home, ...props.initial });
  const [place, setPlace] = createSignal(() => decode(location.hash, fallback()));
  const [creating, setCreating] = createSignal(false);
  const [help, setHelp] = createSignal(false);
  const [palette, setPalette] = createSignal(false);
  const paletteHint = useShortcutHint("mod+k");
  let filter: HTMLDivElement | undefined;

  const go = (next: Partial<Location>) => {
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

  const viewName = createMemo(() => place().view);
  const view = () => views.find((entry) => entry.value === viewName()) ?? views[0];
  const typed = createMemo(() => place().query.trim().toLowerCase());
  const shown = createMemo(() => {
    const query = typed();
    const allowed: readonly string[] = view().statuses;
    return issues.filter(
      (issue) =>
        allowed.includes(issue.status) &&
        (issue.title.toLowerCase().includes(query) || issue.id.toLowerCase().includes(query)),
    );
  });
  const groups = createMemo(() =>
    statuses
      .map((status) => ({ status, issues: shown().filter((issue) => issue.status === status) }))
      .filter((group) => group.issues.length > 0),
  );
  const ordered = () => groups().flatMap((group) => group.issues);
  const open = () => issues.find((issue) => issue.id === place().issue);

  const move = (step: number) => {
    const list = ordered();
    if (list.length === 0) return;
    const at = list.findIndex((issue) => issue.id === place().issue);
    const next = list[Math.min(Math.max(at + step, 0), list.length - 1)]!;
    go({ issue: next.id });
    document.getElementById(rowId(next.id))?.focus();
  };

  useShortcut("j", () => move(1), { repeat: true, description: "Open the next issue" });
  useShortcut("k", () => move(-1), { repeat: true, description: "Open the previous issue" });
  useShortcut("/", () => filter?.querySelector("input")?.focus(), {
    description: "Filter issues",
  });
  useShortcut("c", () => setCreating(true), { description: "Create an issue" });
  useShortcut("?", () => setHelp(true), { description: "Show keyboard shortcuts" });
  useShortcut(
    "escape",
    () => {
      const closed = place().issue;
      go({ issue: null });
      if (closed !== null) document.getElementById(rowId(closed))?.focus();
    },
    { when: () => place().issue !== null, description: "Close the open issue" },
  );

  const act = (value: string) => {
    if (value === "create") setCreating(true);
    else if (value === "shortcuts") setHelp(true);
    else if (value.startsWith("view:")) go({ view: value.slice(5) as ViewName, issue: null });
    else go({ issue: value });
  };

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
          <strong style={{ padding: "0.25rem 0.5rem" }}>Culmen</strong>
        </Sidebar.Header>
        <Sidebar.Content>
          <Sidebar.Group label="Issues">
            <Sidebar.Menu>
              <For each={views}>
                {(entry) => (
                  <Sidebar.MenuItem>
                    <Sidebar.MenuLink
                      href={encode({ ...home, view: entry.value })}
                      current={place().view === entry.value}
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
          <h1 style={{ margin: 0, "font-size": "var(--culmen-font-size-400)", flex: 1 }}>
            {view().label}
          </h1>
          <div ref={filter} style={{ "inline-size": "16rem" }}>
            <TextField
              label={<VisuallyHidden>Filter issues</VisuallyHidden>}
              type="search"
              placeholder="Filter by title or id"
              aria-keyshortcuts="/"
              value={place().query}
              onValueChange={(query) => go({ query })}
            />
          </div>
          <Button variant="outline" onClick={() => setPalette(true)}>
            Search <Kbd>{paletteHint.text()}</Kbd>
          </Button>
          <Button aria-keyshortcuts="C" onClick={() => setCreating(true)}>
            New issue <Kbd>C</Kbd>
          </Button>
          <Button
            variant="ghost"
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
            "grid-template-columns": open() ? "minmax(0, 1fr) 28rem" : "minmax(0, 1fr)",
            "block-size": "calc(45.5rem - 3.5rem)",
          }}
        >
          <div style={{ padding: "0.5rem 1rem", overflow: "auto" }}>
            <Show
              when={groups().length > 0}
              fallback={<p style={muted}>No issues match this filter.</p>}
            >
              <For each={groups()}>
                {(group) => (
                  <section aria-labelledby={`group-${group.status}`}>
                    <h2
                      id={`group-${group.status}`}
                      style={{
                        ...muted,
                        margin: "0.75rem 0 0.25rem",
                        "font-size": "var(--culmen-font-size-200)",
                      }}
                    >
                      {group.status} · {group.issues.length}
                    </h2>
                    <ul style={{ margin: 0, padding: 0, "list-style": "none" }}>
                      <For each={group.issues}>
                        {(issue) => (
                          <li>
                            <a
                              id={rowId(issue.id)}
                              href={encode({ ...place(), issue: issue.id })}
                              aria-current={place().issue === issue.id ? "true" : undefined}
                              style={{
                                display: "grid",
                                "grid-template-columns": "5rem minmax(0, 1fr) auto auto",
                                "align-items": "center",
                                gap: "0.75rem",
                                padding: "0.5rem 0.75rem",
                                "border-radius": "var(--culmen-radius-control)",
                                color: "inherit",
                                "text-decoration": "none",
                                background:
                                  place().issue === issue.id
                                    ? "var(--culmen-color-bg-hover)"
                                    : "transparent",
                              }}
                            >
                              <span style={muted}>{issue.id}</span>
                              <span
                                style={{
                                  overflow: "hidden",
                                  "text-overflow": "ellipsis",
                                  "white-space": "nowrap",
                                }}
                              >
                                {issue.title}
                              </span>
                              <Badge variant={priorityVariant[issue.priority]}>
                                {issue.priority}
                              </Badge>
                              <Avatar.Root size="sm" aria-label={issue.assignee}>
                                <Avatar.Fallback>{initials(issue.assignee)}</Avatar.Fallback>
                              </Avatar.Root>
                            </a>
                          </li>
                        )}
                      </For>
                    </ul>
                  </section>
                )}
              </For>
            </Show>
          </div>
          <Show when={open()}>
            {(issue) => (
              <section
                aria-labelledby="issue-title"
                style={{
                  display: "grid",
                  "align-content": "start",
                  gap: "1rem",
                  padding: "1rem",
                  overflow: "auto",
                  "border-inline-start": border,
                }}
              >
                <header style={{ display: "flex", "align-items": "start", gap: "0.5rem" }}>
                  <div style={{ flex: 1 }}>
                    <span style={muted}>{issue().id}</span>
                    <h2
                      id="issue-title"
                      style={{ margin: 0, "font-size": "var(--culmen-font-size-500)" }}
                    >
                      {issue().title}
                    </h2>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-keyshortcuts="Escape"
                    onClick={() => go({ issue: null })}
                  >
                    Close <Kbd>Esc</Kbd>
                  </Button>
                </header>
                <p style={{ margin: 0 }}>{issue().summary}</p>
                <div
                  style={{ display: "grid", "grid-template-columns": "1fr 1fr", gap: "0.75rem" }}
                >
                  <NativeSelect
                    label="Status"
                    defaultValue={issue().status}
                    items={[...statuses]}
                  />
                  <NativeSelect
                    label="Priority"
                    defaultValue={issue().priority}
                    items={[...priorities]}
                  />
                </div>
                <NativeSelect
                  label="Assignee"
                  defaultValue={issue().assignee}
                  items={[...people]}
                />
                <ActivityLog
                  aria-label="Issue activity"
                  entries={[
                    { title: `${issue().assignee} was assigned`, time: "Mon" },
                    { title: `Priority set to ${issue().priority}`, time: "Mon" },
                    { title: `Moved to ${issue().status}`, time: "Tue" },
                  ]}
                />
                <form
                  style={{ display: "grid", gap: "0.5rem", "justify-items": "end" }}
                  onSubmit={(event) => event.preventDefault()}
                >
                  <div style={{ "inline-size": "100%" }}>
                    <TextArea label="Comment" name="comment" rows={3} />
                  </div>
                  <Button type="submit" size="sm">
                    Comment
                  </Button>
                </form>
              </section>
            )}
          </Show>
        </div>
        <LiveRegion>
          {shown().length === 1 ? "1 issue shown" : `${shown().length} issues shown`}
        </LiveRegion>
      </Sidebar.Inset>
      <CommandPalette
        shortcut="mod+k"
        open={palette()}
        onOpenChange={setPalette}
        onAction={act}
        items={[
          {
            type: "group",
            label: "Actions",
            items: [
              { value: "create", label: "Create an issue", shortcut: "c" },
              { value: "shortcuts", label: "Show keyboard shortcuts", shortcut: "?" },
            ],
          },
          {
            type: "group",
            label: "Views",
            items: views.map((entry) => ({ value: `view:${entry.value}`, label: entry.label })),
          },
          {
            type: "group",
            label: "Issues",
            items: issues.map((issue) => ({
              value: issue.id,
              label: issue.title,
              keywords: [issue.id],
            })),
          },
        ]}
      />
      <Dialog.Root open={creating()} onOpenChange={setCreating}>
        <Dialog.Content>
          <Dialog.Title>New issue</Dialog.Title>
          <Dialog.Description>It is added to the top of Todo.</Dialog.Description>
          <form
            style={{ display: "grid", gap: "1rem" }}
            onSubmit={(event) => {
              event.preventDefault();
              setCreating(false);
            }}
          >
            <TextField label="Title" name="title" required />
            <NativeSelect
              label="Priority"
              name="priority"
              defaultValue="Medium"
              items={[...priorities]}
            />
            <Dialog.Actions>
              <Dialog.Close variant="outline">Cancel</Dialog.Close>
              <Button type="submit">Create issue</Button>
            </Dialog.Actions>
          </form>
        </Dialog.Content>
      </Dialog.Root>
      <Dialog.Root open={help()} onOpenChange={setHelp}>
        <Dialog.Content size="sm">
          <Dialog.Title>Keyboard shortcuts</Dialog.Title>
          <Dialog.Description>They pause while you type in a field.</Dialog.Description>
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
  title: "Blocks/Issue tracker",
  parameters: { screenshot: { width: 1280, height: 760 }, layout: "fullscreen" },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const TrackerList: Story = { render: () => <Tracker /> };

export const TrackerIssueOpen: Story = {
  render: () => <Tracker initial={{ issue: "CUL-142" }} />,
};

export const TrackerFiltered: Story = {
  render: () => <Tracker initial={{ view: "all", query: "retry" }} />,
};
