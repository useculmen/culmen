import "@culmen/css/app-shell.css";
import "@culmen/css/activity-log.css";
import "@culmen/css/alert.css";
import "@culmen/css/avatar.css";
import "@culmen/css/badge.css";
import "@culmen/css/board.css";
import "@culmen/css/button.css";
import "@culmen/css/command-palette.css";
import "@culmen/css/dialog.css";
import "@culmen/css/drawer.css";
import "@culmen/css/empty.css";
import "@culmen/css/field.css";
import "@culmen/css/filter-bar.css";
import "@culmen/css/grid.css";
import "@culmen/css/heading.css";
import "@culmen/css/icon.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/input-group.css";
import "@culmen/css/kbd.css";
import "@culmen/css/link-list.css";
import "@culmen/css/scope-switcher.css";
import "@culmen/css/shortcut-list.css";
import "@culmen/css/live-region.css";
import "@culmen/css/menu.css";
import "@culmen/css/native-select.css";
import "@culmen/css/sidebar.css";
import "@culmen/css/split-view.css";
import "@culmen/css/skeleton.css";
import "@culmen/css/stack.css";
import "@culmen/css/text.css";
import "@culmen/css/text-area.css";
import "@culmen/css/text-field.css";
import "@culmen/css/toggle.css";
import "@culmen/css/toggle-group.css";
import "@culmen/css/tooltip.css";
import "@culmen/css/visually-hidden.css";
import type { ActivityEntry, Scope } from "@culmen/core";
import type { IconName } from "@culmen/icons";
import { createMenuController } from "@ui-sdk/core/menu";
import { useShortcut } from "@ui-sdk/solid/shortcuts";
import { matchesFilters, type FilterField, type GridFilter } from "@culmen/core/filter";
import { browserStorage, urlFilters, urlFlag, urlText } from "@culmen/core/url-state";
import { createMemo, createSignal, flush, For, onCleanup, Show, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { AppShell } from "../app-shell/app-shell.tsx";
import { Alert } from "../alert/alert.tsx";
import { ActivityLog } from "../activity-log/activity-log.tsx";
import { Avatar } from "../avatar/avatar.tsx";
import { Badge } from "../badge/badge.tsx";
import { Board, type BoardChangeDetails } from "../board/board.tsx";
import { Button } from "../button/button.tsx";
import { CommandPalette } from "../command-palette/command-palette.tsx";
import { Dialog } from "../dialog/dialog.tsx";
import { Empty } from "../empty/empty.tsx";
import { FilterBar } from "../filter-bar/filter-bar.tsx";
import { Grid } from "../grid/grid.tsx";
import { Heading } from "../heading/heading.tsx";
import { Icon } from "../icon/icon.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { InputGroup } from "../input-group/input-group.tsx";
import { LinkList } from "../link-list/link-list.tsx";
import { ScopeSwitcher } from "../scope-switcher/scope-switcher.tsx";
import { ShortcutList } from "../shortcut-list/shortcut-list.tsx";
import { LiveRegion } from "../live-region/live-region.tsx";
import { Menu } from "../menu/menu.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { Sidebar } from "../sidebar/sidebar.tsx";
import { Skeleton } from "../skeleton/skeleton.tsx";
import { SplitView } from "../split-view/split-view.tsx";
import { Stack } from "../stack/stack.tsx";
import { Text } from "../text/text.tsx";
import { TextArea } from "../text-area/text-area.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { Toggle } from "../toggle/toggle.tsx";
import { ToggleGroup } from "../toggle-group/toggle-group.tsx";
import { createUrlState } from "../url-state/url-state.ts";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";
import { ShortcutButton } from "./shortcut-button.tsx";
import { clearHash, hashLink, hashUrl } from "./hash-url.ts";
import { listClosed } from "./list-closed.ts";

const statuses = ["In progress", "Todo", "Backlog", "Done"] as const;
const priorities = ["Urgent", "High", "Medium", "Low"] as const;
const people = ["Ada Okafor", "Grace Lin", "Omar Haddad", "Lena Fischer"] as const;

const filterFields: FilterField[] = [
  { key: "priority", label: "Priority", options: [...priorities] },
  { key: "assignee", label: "Assignee", options: [...people] },
];

interface Issue {
  id: string;
  title: string;
  status: (typeof statuses)[number];
  priority: (typeof priorities)[number];
  assignee: (typeof people)[number];
  summary: string;
}

const firstIssues: Issue[] = [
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

const meridianIssues: Issue[] = [
  {
    id: "MER-24",
    title: "Map tiles load twice on a slow connection",
    status: "In progress",
    priority: "High",
    assignee: "Lena Fischer",
    summary: "The second request starts before the first one ends. Reuse the first.",
  },
  {
    id: "MER-21",
    title: "Remember the last route",
    status: "Todo",
    priority: "Medium",
    assignee: "Grace Lin",
    summary: "Drivers plan the same route each morning and enter it again.",
  },
];

const projects: readonly Scope[] = [
  { value: "CUL", label: "Culmen", description: "Design system" },
  { value: "MER", label: "Meridian", description: "Maps and routes" },
];

const fields = {
  status: { label: "Status", options: statuses, key: "s" },
  priority: { label: "Priority", options: priorities, key: "p" },
  assignee: { label: "Assignee", options: people, key: "a" },
} as const;

type Field = keyof typeof fields;

const fieldNames = Object.keys(fields) as Field[];

const stages = ["Backlog", "Todo", "In progress", "Done"] as const satisfies Issue["status"][];

const views = [
  { value: "active", label: "Active", icon: "circle-dot", statuses: ["In progress", "Todo"] },
  { value: "backlog", label: "Backlog", icon: "circle-dashed", statuses: ["Backlog"] },
  { value: "all", label: "All issues", icon: "list", statuses: [...statuses] },
] as const;

type ViewName = (typeof views)[number]["value"];

type Layout = "list" | "board";

interface Place {
  view: ViewName;
  layout: Layout;
  issue: string | null;
  query: string;
  filters: readonly GridFilter[];
}

const statusIcon: Record<Issue["status"], { name: IconName; color: string }> = {
  "In progress": { name: "circle-dot", color: "var(--culmen-color-warning-text)" },
  Todo: { name: "circle", color: "var(--culmen-color-fg-muted)" },
  Backlog: { name: "circle-dashed", color: "var(--culmen-color-fg-muted)" },
  Done: { name: "success", color: "var(--culmen-color-success-text)" },
};

function StatusIcon(props: { status: Issue["status"] }) {
  return (
    <Icon
      icon={statusIcon[props.status].name}
      size="sm"
      style={{ color: statusIcon[props.status].color, flex: "none" }}
      decorative
    />
  );
}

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

const fieldLabel = (issue: Issue, field: Field) =>
  `${fields[field].label} of ${issue.id}: ${issue[field]}`;

const groupId = (status: Issue["status"]) => `group-${status.replace(" ", "-")}`;

const rowId = (id: string) => `issue-${id}`;

const muted = { color: "var(--culmen-color-fg-muted)" };

const border = "1px solid var(--culmen-color-border-default)";

const settings = { source: browserStorage("tracker-example") };

type Load = "ready" | "loading" | "failed";

function Tracker(props: { initial?: Partial<Place>; issues?: Issue[]; load?: Load }) {
  const given = untrack(() => props.issues ?? [...firstIssues, ...meridianIssues]);
  const original = new Map(given.map((issue) => [issue.id, issue]));
  const [everyIssue, setIssues] = createSignal<readonly Issue[]>(given);
  const source = { source: hashUrl };
  const initial = untrack(() => props.initial ?? {});
  const [projectParam] = createUrlState("project", urlText("CUL"), source);
  const [viewParam, setView] = createUrlState("view", urlText(initial.view ?? "active"), source);
  const [layoutParam, setLayout] = createUrlState(
    "layout",
    urlText(initial.layout ?? "list"),
    source,
  );
  const [issueId, setIssue] = createUrlState("issue", urlText(initial.issue ?? null), source);
  const [queryParam, setQuery] = createUrlState("q", urlText(initial.query ?? ""), source);
  const [filters, setFilters] = createUrlState(
    "filter",
    {
      ...urlFilters,
      parse: (raw) => (raw === null ? [...(initial.filters ?? [])] : urlFilters.parse(raw)),
    },
    source,
  );
  const [load, setLoad] = createSignal(() => props.load ?? "ready");
  const [drafts, setDrafts] = createSignal<Record<string, string>>({});
  const [entries, setEntries] = createSignal<Record<string, ActivityEntry[]>>({});
  const [collapsed, setCollapsed] = createUrlState("collapsed", urlFlag, settings);
  const [creating, setCreating] = createSignal(false);
  const [help, setHelp] = createSignal(false);
  const [palette, setPalette] = createSignal(false);
  const [palettePages, setPalettePages] = createSignal<string[]>([]);
  const [target, setTarget] = createSignal<string | null>(null);
  const [quick, setQuick] = createSignal<{ id: string; field: Field; anchor: HTMLElement }>();
  const [quickOpen, setQuickOpen] = createSignal(false);
  const [said, setSaid] = createSignal("");
  const quickMenu = createMenuController();
  let returnTo: { id: string; at: number } | undefined;
  let filter: HTMLDivElement | undefined;

  const query = () => queryParam() ?? "";
  const link = (next: Pick<Place, "issue"> & { project?: string }) =>
    hashLink({
      project: project(),
      view: viewName(),
      layout: layout(),
      q: query(),
      filter: urlFilters.serialize(filters()),
      ...next,
    });

  onCleanup(clearHash);

  const project = () =>
    projects.find((entry) => entry.value === projectParam())?.value ?? projects[0]!.value;
  const issues = createMemo(() =>
    everyIssue().filter((issue) => issue.id.startsWith(`${project()}-`)),
  );
  const openProject = (next: string) => {
    hashUrl.write(link({ issue: null, project: next }).slice(1), "push");
  };
  const view = () => views.find((entry) => entry.value === viewParam()) ?? views[0];
  const viewName = () => view().value;
  const layout = (): Layout => (layoutParam() === "board" ? "board" : "list");
  const typed = createMemo(() => query().trim().toLowerCase());
  const shown = createMemo(() => {
    const text = typed();
    const allowed: readonly string[] = view().statuses;
    return issues().filter(
      (issue) =>
        allowed.includes(issue.status) &&
        matchesFilters((key) => issue[key as keyof Issue], filters()) &&
        (issue.title.toLowerCase().includes(text) || issue.id.toLowerCase().includes(text)),
    );
  });
  const groups = createMemo(() =>
    statuses
      .map((status) => ({ status, issues: shown().filter((issue) => issue.status === status) }))
      .filter((group) => group.issues.length > 0),
  );
  const columns = createMemo(() =>
    stages
      .filter((status) => (view().statuses as readonly string[]).includes(status))
      .map((status) => ({ id: status, label: status })),
  );
  const cards = createMemo(() =>
    shown().map((issue) => ({ id: issue.id, label: issue.title, column: issue.status, issue })),
  );
  const ordered = () =>
    layout() === "board"
      ? columns().flatMap(({ id }) => shown().filter((issue) => issue.status === id))
      : groups().flatMap((group) => group.issues);
  const elementOf = (id: string) =>
    layout() === "board"
      ? document.querySelector<HTMLElement>(`[data-card="${id}"] > .culmen-board__handle`)
      : document.getElementById(rowId(id));
  const open = () => issues().find((issue) => issue.id === issueId());

  const history = createMemo((): ActivityEntry[] => {
    const issue = original.get(issueId() ?? "");
    if (!issue) return [];
    return [
      { title: `${issue.assignee} was assigned`, time: "Mon" },
      { title: `Priority set to ${issue.priority}`, time: "Mon" },
      { title: `Moved to ${issue.status}`, time: "Tue" },
    ];
  });
  const activity = () => [...history(), ...(entries()[issueId() ?? ""] ?? [])];

  const move = (step: number) => {
    const list = ordered();
    if (list.length === 0) return;
    const listed = list.findIndex((issue) => issue.id === issueId());
    const left = returnTo && returnTo.id === issueId() ? returnTo.at : -1;
    const at = listed < 0 && left >= 0 && step > 0 ? left - 1 : Math.max(listed, left);
    const next = list[Math.min(Math.max(at + step, 0), list.length - 1)]!;
    setIssue(next.id);
    elementOf(next.id)?.focus();
  };

  const close = () => {
    const closed = issueId();
    setIssue(null);
    const next = ordered()[0];
    const row = closed === null ? null : elementOf(closed);
    (row ?? (next && elementOf(next.id)) ?? document.getElementById("main"))?.focus();
  };

  useShortcut("j", () => move(1), {
    repeat: true,
    when: listClosed,
    description: "Open the next issue",
  });
  useShortcut("k", () => move(-1), {
    repeat: true,
    when: listClosed,
    description: "Open the previous issue",
  });
  useShortcut("/", () => filter?.querySelector("input")?.focus(), {
    when: listClosed,
    description: "Filter issues",
  });
  useShortcut("c", () => setCreating(true), { when: listClosed, description: "Create an issue" });
  for (const field of fieldNames)
    useShortcut(fields[field].key, () => openPalette(field), {
      when: () => focusedIssue() !== null && listClosed(),
      description: `Change the ${field} of the issue`,
    });
  useShortcut("?", () => setHelp(true), {
    when: listClosed,
    description: "Show keyboard shortcuts",
  });
  useShortcut(
    "escape",
    () => {
      close();
    },
    { when: () => issueId() !== null, description: "Close the open issue" },
  );

  const record = (id: string, entry: ActivityEntry) =>
    setEntries((all) => ({ ...all, [id]: [...(all[id] ?? []), entry] }));

  const edit = (id: string, field: Field, value: string) => {
    const issue = issues().find((entry) => entry.id === id);
    if (!issue || issue[field] === value) return;
    returnTo = { id, at: ordered().findIndex((entry) => entry.id === id) };
    setSaid(`${id}: ${fields[field].label} changed to ${value}`);
    setIssues((all) =>
      all.map((entry) => (entry === issue ? { ...issue, [field]: value } : entry)),
    );
    record(id, { title: `${fields[field].label} changed to ${value}`, time: "Now" });
  };

  const rowToFocus = () => {
    if (!returnTo) return null;
    const { id, at } = returnTo;
    const list = ordered();
    if (id === issueId() && !list.some((issue) => issue.id === id))
      return document.getElementById("issue-title");
    const next = list.find((issue) => issue.id === id) ?? list[Math.min(at, list.length - 1)];
    return next ? elementOf(next.id) : null;
  };

  const focusedIssue = () => {
    const row = document.activeElement?.closest<HTMLElement>("[data-issue], [data-card]");
    return row?.dataset["issue"] ?? row?.dataset["card"] ?? open()?.id ?? null;
  };

  const place = ({ card, to, before, after }: BoardChangeDetails["move"]) => {
    const issue = issues().find((entry) => entry.id === card);
    if (!issue) return;
    const status = to as Issue["status"];
    setSaid("");
    setIssues((all) => {
      const others = all.filter((entry) => entry !== issue);
      const at =
        before === undefined
          ? others.findIndex((entry) => entry.id === after) + 1
          : others.findIndex((entry) => entry.id === before);
      return others.toSpliced(at, 0, { ...issue, status });
    });
    if (status !== issue.status)
      record(issue.id, { title: `Status changed to ${status}`, time: "Now" });
  };

  const openPalette = (page?: Field) => {
    returnTo = undefined;
    setTarget(focusedIssue());
    setPalettePages(page ? [page] : []);
    setPalette(true);
  };

  const openQuick = (id: string, field: Field, anchor: HTMLElement) => {
    returnTo = undefined;
    setQuick({ id, field, anchor });
    setQuickOpen(true);
    flush();
    void quickMenu.open();
  };

  const create = (form: HTMLFormElement) => {
    if (!creating()) return;
    const data = new FormData(form);
    const last = Math.max(100, ...issues().map((issue) => Number(issue.id.slice(4))));
    const issue: Issue = {
      id: `${project()}-${last + 1}`,
      title: String(data.get("title")).trim(),
      status: "Todo",
      priority: data.get("priority") as Issue["priority"],
      assignee: data.get("assignee") as Issue["assignee"],
      summary: "",
    };
    setIssues((all) => [issue, ...all]);
    record(issue.id, { title: "You created the issue", time: "Now" });
    setCreating(false);
    setIssue(issue.id);
    flush();
    const hidden = shown().includes(issue) ? "" : ". This view does not show it";
    setSaid(`Created ${issue.id}${hidden}`);
  };

  const comment = (id: string) => {
    const text = drafts()[id]?.trim();
    if (!text) return;
    record(id, { title: "You commented", detail: text, time: "Now" });
    setDrafts((all) => ({ ...all, [id]: "" }));
  };

  const act = (value: string) => {
    const [field, choice] = value.split(":") as [Field, string];
    const id = target();
    if (field in fields && choice && id) edit(id, field, choice);
    else if (value === "create") setCreating(true);
    else if (value === "shortcuts") setHelp(true);
    else if (value.startsWith("view:")) {
      setView(value.slice(5));
      setIssue(null);
    } else setIssue(value);
  };

  const QuickButton = (own: { issue: Issue; field: Field; children: JSX.Element }) => (
    <Button
      variant="ghost"
      size="sm"
      tabindex="-1"
      style={{ "--culmen-button-padding": "var(--culmen-space-1-5)" }}
      aria-label={own.field === "assignee" ? undefined : fieldLabel(own.issue, own.field)}
      aria-haspopup="menu"
      aria-expanded={
        quickOpen() && quick()?.id === own.issue.id && quick()?.field === own.field
          ? "true"
          : "false"
      }
      aria-keyshortcuts={fields[own.field].key}
      onClick={(event) => openQuick(own.issue.id, own.field, event.currentTarget)}
    >
      {own.children}
    </Button>
  );

  return (
    <AppShell.Root>
      <Sidebar.Provider
        open={!collapsed()}
        onOpenChange={(expanded) => setCollapsed(!expanded)}
        style={{
          "font-family": "var(--culmen-font-family-text)",
          color: "var(--culmen-color-fg-default)",
        }}
      >
        <Sidebar.Root collapsible="icon">
          <Sidebar.Header>
            <ScopeSwitcher
              label="Project"
              scopes={projects}
              value={project()}
              onValueChange={openProject}
            />
          </Sidebar.Header>
          <Sidebar.Content>
            <Sidebar.Group label="Issues">
              <Sidebar.Menu>
                <For each={views}>
                  {(entry) => (
                    <Sidebar.MenuItem>
                      <Sidebar.MenuLink
                        href={hashLink({
                          project: project(),
                          view: entry.value,
                          layout: layout(),
                        })}
                        current={viewName() === entry.value}
                        icon={<Icon icon={entry.icon} decorative />}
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
        <Sidebar.Inset
          id="main"
          tabindex="-1"
          style={{
            display: "grid",
            "grid-template-rows": "auto auto minmax(0, 1fr)",
            "grid-template-columns": "minmax(0, 1fr)",
            "block-size": "100dvh",
          }}
        >
          <Stack
            as="header"
            direction="row"
            align="center"
            gap="3"
            wrap
            style={{ padding: "0.5rem 1rem", "border-block-end": border }}
          >
            <Sidebar.Trigger />
            <Heading level={1} size="md" style={{ flex: "1 0 auto" }}>
              {view().label}
            </Heading>
            <div
              ref={filter}
              style={{
                flex: "0 1 16rem",
                "margin-block-start": "calc(-1 * var(--culmen-space-1-5))",
              }}
            >
              <InputGroup
                label={<VisuallyHidden>Filter issues</VisuallyHidden>}
                start={<Icon icon="search" decorative />}
                type="search"
                placeholder="Filter by title or id"
                aria-keyshortcuts="/"
                value={query()}
                onValueChange={setQuery}
              />
            </div>
            <ToggleGroup
              aria-label="Layout"
              value={[layout()]}
              deselectable={false}
              onValueChange={([next]) => setLayout(next ?? "list")}
            >
              <Toggle value="list" aria-label="List">
                <Icon icon="list" decorative />
              </Toggle>
              <Toggle value="board" aria-label="Board">
                <Icon icon="kanban" decorative />
              </Toggle>
            </ToggleGroup>
            <ShortcutButton
              keys="mod+k"
              variant="outline"
              icon="search"
              aria-label="Search"
              onClick={() => openPalette()}
            />
            <ShortcutButton keys="c" startIcon="add" onClick={() => setCreating(true)}>
              New issue
            </ShortcutButton>
            <IconButton
              icon="help"
              aria-label="Keyboard shortcuts"
              aria-keyshortcuts="?"
              onClick={() => setHelp(true)}
            />
          </Stack>
          <FilterBar
            aria-label="Issue filters"
            fields={filterFields}
            filters={filters()}
            onFiltersChange={setFilters}
            resultCount={load() === "ready" ? shown().length : undefined}
            style={{ padding: "0.5rem 1rem", "border-block-end": border }}
          />
          <SplitView.Root
            open={open() !== undefined}
            style={{ "--culmen-split-view-list-size": "calc(100% - 30rem)" }}
          >
            <SplitView.List
              aria-busy={load() === "loading" ? "true" : undefined}
              style={{ padding: "0.5rem 1rem", "scroll-padding-block-start": "2.5rem" }}
            >
              <Show when={load() === "loading"}>
                <Stack
                  gap="4"
                  role="status"
                  aria-label="Loading the issues"
                  style={{ padding: "1rem 0" }}
                >
                  <For each={[1, 2, 3, 4, 5, 6]}>{() => <Skeleton shape="text" />}</For>
                </Stack>
              </Show>
              <Show when={load() === "failed"}>
                <Alert.Root variant="danger" style={{ "margin-block-start": "0.5rem" }}>
                  <Alert.Title>The issues did not load</Alert.Title>
                  <Alert.Description>
                    <Stack gap="2" align="start">
                      The server did not answer. Nothing was changed.
                      <Button
                        variant="outline"
                        size="sm"
                        startIcon="refresh"
                        onClick={() => setLoad("ready")}
                      >
                        Try again
                      </Button>
                    </Stack>
                  </Alert.Description>
                </Alert.Root>
              </Show>
              <Show when={load() === "ready" && shown().length === 0}>
                <Empty.Root>
                  <Empty.Title level={2}>No issues here</Empty.Title>
                  <Empty.Description>
                    {issues().length === 0
                      ? "Create the first issue and it shows up in this list."
                      : "No issue matches this view and filter."}
                  </Empty.Description>
                  <Empty.Actions>
                    <Show
                      when={issues().length > 0}
                      fallback={
                        <Button startIcon="add" onClick={() => setCreating(true)}>
                          New issue
                        </Button>
                      }
                    >
                      <Button
                        variant="outline"
                        onClick={() => {
                          setQuery("");
                          setFilters([]);
                        }}
                      >
                        Clear the filters
                      </Button>
                    </Show>
                  </Empty.Actions>
                </Empty.Root>
              </Show>
              <Show when={load() === "ready" && layout() === "board" && shown().length > 0}>
                <Board
                  aria-label={view().label}
                  headingLevel={2}
                  columns={columns()}
                  cards={cards()}
                  onCardsChange={(_, details) => place(details.move)}
                  cardHref={(card) => link({ issue: card.id })}
                  current={issueId() ?? undefined}
                  style={{ "block-size": "100%" }}
                >
                  {(card) => (
                    <>
                      <Text tone="muted" size="sm">
                        {card.id}
                      </Text>
                      <Badge variant={priorityVariant[card.issue.priority]}>
                        {card.issue.priority}
                      </Badge>
                      <Avatar.Root
                        size="sm"
                        aria-label={card.issue.assignee}
                        style={{ "margin-inline-start": "auto" }}
                      >
                        <Avatar.Fallback>{initials(card.issue.assignee)}</Avatar.Fallback>
                      </Avatar.Root>
                    </>
                  )}
                </Board>
              </Show>
              <Show when={load() === "ready" && layout() === "list"}>
                <For each={groups()} keyed={(group) => group.status}>
                  {(group) => (
                    <section aria-labelledby={groupId(group().status)}>
                      <Heading
                        id={groupId(group().status)}
                        level={2}
                        size="sm"
                        style={{
                          ...muted,
                          position: "sticky",
                          "inset-block-start": "-0.5rem",
                          "z-index": 1,
                          padding: "0.75rem 0 0.25rem",
                          background: "var(--culmen-color-bg-canvas)",
                        }}
                      >
                        <span style={{ display: "flex", "align-items": "center", gap: "0.5rem" }}>
                          <StatusIcon status={group().status} />
                          {group().status} · {group().issues.length}
                        </span>
                      </Heading>
                      <LinkList.Root virtual>
                        <For each={group().issues} keyed={(issue) => issue.id}>
                          {(issue) => (
                            <li
                              class="culmen-link-list__item"
                              data-issue={issue().id}
                              style={{
                                display: "grid",
                                "grid-template-columns": "auto minmax(0, 1fr) auto auto",
                                "align-items": "center",
                              }}
                            >
                              <QuickButton issue={issue()} field="status">
                                <StatusIcon status={issue().status} />
                              </QuickButton>
                              <a
                                id={rowId(issue().id)}
                                class="culmen-link-list__link"
                                href={link({ issue: issue().id })}
                                aria-current={issueId() === issue().id ? "true" : undefined}
                              >
                                <Text tone="muted" style={{ flex: "0 0 4.25rem" }}>
                                  {issue().id}
                                </Text>
                                <Text truncate>{issue().title}</Text>
                              </a>
                              <QuickButton issue={issue()} field="priority">
                                <Badge variant={priorityVariant[issue().priority]}>
                                  {issue().priority}
                                </Badge>
                              </QuickButton>
                              <QuickButton issue={issue()} field="assignee">
                                <Avatar.Root size="sm" aria-label={fieldLabel(issue(), "assignee")}>
                                  <Avatar.Fallback>{initials(issue().assignee)}</Avatar.Fallback>
                                </Avatar.Root>
                              </QuickButton>
                            </li>
                          )}
                        </For>
                      </LinkList.Root>
                    </section>
                  )}
                </For>
              </Show>
            </SplitView.List>
            <Show when={open()}>
              {(issue) => (
                <SplitView.Detail>
                  <section
                    aria-labelledby="issue-title"
                    style={{
                      display: "grid",
                      "grid-template-rows": "auto minmax(0, 1fr)",
                      "grid-template-columns": "minmax(0, 1fr)",
                      "block-size": "100%",
                    }}
                  >
                    <Stack
                      as="header"
                      direction="row"
                      align="start"
                      gap="2"
                      style={{ padding: "1rem 1rem 0.5rem" }}
                    >
                      <Stack gap="1" style={{ flex: 1 }}>
                        <Stack direction="row" align="center" gap="2">
                          <StatusIcon status={issue().status} />
                          <Text tone="muted">{issue().id}</Text>
                        </Stack>
                        <Heading id="issue-title" tabindex="-1" level={2} size="lg">
                          {issue().title}
                        </Heading>
                      </Stack>
                      <ShortcutButton
                        keys="escape"
                        variant="ghost"
                        size="sm"
                        icon="close"
                        aria-label="Close"
                        onClick={close}
                      />
                    </Stack>
                    <Stack gap="4" style={{ padding: "0.5rem 1rem 1rem", overflow: "auto" }}>
                      <Show when={issue().summary}>
                        {(summary) => <Text as="p">{summary()}</Text>}
                      </Show>
                      <Grid columns="2">
                        <NativeSelect
                          label="Status"
                          value={issue().status}
                          onValueChange={(value) => edit(issue().id, "status", value)}
                          items={[...statuses]}
                        />
                        <NativeSelect
                          label="Priority"
                          value={issue().priority}
                          onValueChange={(value) => edit(issue().id, "priority", value)}
                          items={[...priorities]}
                        />
                      </Grid>
                      <NativeSelect
                        label="Assignee"
                        value={issue().assignee}
                        onValueChange={(value) => edit(issue().id, "assignee", value)}
                        items={[...people]}
                      />
                      <ActivityLog aria-label="Issue activity" entries={activity()} />
                      <form
                        style={{ display: "grid", gap: "0.5rem", "justify-items": "end" }}
                        onSubmit={(event) => {
                          event.preventDefault();
                          comment(issue().id);
                        }}
                      >
                        <div style={{ "inline-size": "100%" }}>
                          <TextArea
                            label="Comment"
                            name="comment"
                            rows={3}
                            submitShortcut="mod+enter"
                            value={drafts()[issue().id] ?? ""}
                            onValueChange={(text) =>
                              setDrafts((all) => ({ ...all, [issue().id]: text }))
                            }
                          />
                        </div>
                        <Button type="submit" size="sm">
                          Comment
                        </Button>
                      </form>
                    </Stack>
                  </section>
                </SplitView.Detail>
              )}
            </Show>
          </SplitView.Root>
        </Sidebar.Inset>
        <LiveRegion>
          <VisuallyHidden>{said()}</VisuallyHidden>
        </LiveRegion>
        <Menu.Root
          controller={quickMenu}
          onOpenChange={(next) => {
            if (!next) setQuickOpen(false);
          }}
          onOpenChangeComplete={(next) => {
            const id = quick()?.id;
            if (!next && id && document.activeElement === document.body) elementOf(id)?.focus();
          }}
        >
          <Show when={quick()}>
            {(at) => (
              <Menu.Content
                anchor={at().anchor}
                aria-label={`${fields[at().field].label} of ${at().id}`}
                finalFocus={() => rowToFocus() ?? document.getElementById(rowId(at().id))}
              >
                <Menu.RadioGroup
                  value={issues().find((issue) => issue.id === at().id)?.[at().field] ?? ""}
                  onValueChange={(value) => edit(at().id, at().field, value)}
                >
                  <For each={fields[at().field].options}>
                    {(option) => (
                      <Menu.RadioItem value={option} closeOnSelect>
                        {option}
                      </Menu.RadioItem>
                    )}
                  </For>
                </Menu.RadioGroup>
              </Menu.Content>
            )}
          </Show>
        </Menu.Root>
        <CommandPalette
          shortcut="mod+k"
          open={palette()}
          pages={palettePages()}
          placeholder={
            palettePages()[0] === undefined
              ? "Search commands"
              : `Change ${palettePages()[0]} of ${target()}`
          }
          onPagesChange={setPalettePages}
          onOpenChange={(next) => {
            if (next) return openPalette();
            setPalette(false);
            flush();
            const row = rowToFocus();
            requestAnimationFrame(() => row?.focus());
          }}
          onAction={act}
          items={[
            ...(target() === null
              ? []
              : [
                  {
                    type: "group" as const,
                    label: target()!,
                    items: fieldNames.map((field) => ({
                      value: field,
                      label: `Change ${field}`,
                      shortcut: fields[field].key,
                      items: fields[field].options.map((option) => ({
                        value: `${field}:${option}`,
                        label: option,
                      })),
                    })),
                  },
                ]),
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
              items: issues().map((issue) => ({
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
              onSubmit={(event) => {
                event.preventDefault();
                create(event.currentTarget);
              }}
            >
              <Dialog.Body>
                <TextField label="Title" name="title" pattern=".*\S.*" required />
                <NativeSelect
                  label="Priority"
                  name="priority"
                  defaultValue="Medium"
                  items={[...priorities]}
                />
                <NativeSelect label="Assignee" name="assignee" items={[...people]} />
              </Dialog.Body>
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
            <Dialog.Body>
              <Show when={help()}>
                <ShortcutList />
              </Show>
            </Dialog.Body>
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
  title: "Blocks/Issue tracker",
  parameters: {
    screenshot: { width: 1280, height: 760 },
    layout: "fullscreen",
    docs: { story: { height: "48rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const TrackerList: Story = {
  parameters: { phoneHeight: 896 },
  render: () => <Tracker />,
};

export const TrackerIssueOpen: Story = {
  parameters: { phoneHeight: 896 },
  render: () => <Tracker initial={{ issue: "CUL-142" }} />,
};

const thousandIssues: Issue[] = Array.from({ length: 1000 }, (_, index) => {
  const from = firstIssues[index % firstIssues.length]!;
  return {
    ...from,
    id: `CUL-${2000 - index}`,
    status: statuses[index % statuses.length]!,
    priority: priorities[(index >> 2) % priorities.length]!,
    assignee: people[(index >> 4) % people.length]!,
  };
});

export const TrackerThousandIssues: Story = {
  render: () => <Tracker issues={thousandIssues} initial={{ view: "all" }} />,
};

export const TrackerBoard: Story = {
  parameters: { phoneHeight: 896 },
  render: () => <Tracker initial={{ view: "all", layout: "board" }} />,
};

export const TrackerFiltered: Story = {
  render: () => (
    <Tracker
      initial={{
        view: "all",
        filters: [{ key: "assignee", operator: "is", values: ["Ada Okafor", "Omar Haddad"] }],
      }}
    />
  ),
};

export const TrackerLoading: Story = { render: () => <Tracker load="loading" /> };

export const TrackerLoadFailed: Story = { render: () => <Tracker load="failed" /> };

export const TrackerNoIssues: Story = { render: () => <Tracker issues={[]} /> };

export const TrackerNothingFound: Story = {
  render: () => <Tracker initial={{ view: "all", query: "billing" }} />,
};
