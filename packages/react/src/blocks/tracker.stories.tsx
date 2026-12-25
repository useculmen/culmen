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
import type { ActivityEntry, CommandPaletteData } from "@culmen/core";
import { isFocusLost } from "@culmen/core/controls";
import type { BoardChangeDetails } from "@culmen/core/engines/board";
import { matchesFilters } from "@culmen/core/filter";
import { browserStorage, urlFilters, urlFlag, urlText } from "@culmen/core/url-state";
import { clearHash, hashLink, hashUrl } from "@culmen/conformance/samples/hash-url";
import { initials } from "@culmen/conformance/samples/initials";
import { listClosed } from "@culmen/conformance/samples/list-closed";
import {
  fieldLabel,
  fieldNames,
  fields,
  filterFields,
  firstIssues,
  groupId,
  meridianIssues,
  people,
  priorities,
  priorityVariant,
  projects,
  rowId,
  stages,
  statuses,
  statusIcon,
  thousandIssues,
  views,
  type Field,
  type Issue,
  type Layout,
  type Load,
  type Place,
} from "@culmen/conformance/samples/tracker";
import { createMenuController } from "@ui-sdk/core/menu";
import { useShortcut } from "@ui-sdk/react/shortcuts";
import {
  createContext,
  memo,
  use,
  useDeferredValue,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import { flushSync } from "react-dom";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ActivityLog } from "../activity-log/activity-log.tsx";
import { Alert } from "../alert/index.ts";
import { AppShell } from "../app-shell/index.ts";
import { Avatar } from "../avatar/index.ts";
import { Badge } from "../badge/badge.tsx";
import { Board } from "../board/board.tsx";
import { Button } from "../button/button.tsx";
import { CommandPalette } from "../command-palette/command-palette.tsx";
import { Dialog } from "../dialog/index.ts";
import { Empty } from "../empty/index.ts";
import { FilterBar } from "../filter-bar/filter-bar.tsx";
import { Grid } from "../grid/grid.tsx";
import { Heading } from "../heading/heading.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { Icon } from "../icon/icon.tsx";
import { InputGroup } from "../input-group/input-group.tsx";
import { LinkList } from "../link-list/index.ts";
import { LiveRegion } from "../live-region/live-region.tsx";
import { Menu } from "../menu/index.ts";
import { NativeSelect } from "../native-select/native-select.tsx";
import { ScopeSwitcher } from "../scope-switcher/scope-switcher.tsx";
import { ShortcutList } from "../shortcut-list/shortcut-list.tsx";
import { Sidebar } from "../sidebar/index.ts";
import { Skeleton } from "../skeleton/skeleton.tsx";
import { SplitView } from "../split-view/index.ts";
import { Stack } from "../stack/stack.tsx";
import { TextArea } from "../text-area/text-area.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { Text } from "../text/text.tsx";
import { ToggleGroup } from "../toggle-group/toggle-group.tsx";
import { Toggle } from "../toggle/toggle.tsx";
import { useUrlState } from "../url-state/index.ts";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";
import { createHashStore } from "./hash-store.ts";
import { cached, keepingItems, useScreen } from "./screen-store.ts";
import { ShortcutButton } from "./shortcut-button.tsx";

const muted = { color: "var(--culmen-color-fg-muted)" };

const border = "1px solid var(--culmen-color-border-default)";

const settings = { source: browserStorage("tracker-example") };

interface QuickChange {
  id: string;
  field: Field;
  anchor: HTMLElement;
}

interface TrackerState {
  issues: readonly Issue[];
  load: Load;
  drafts: Record<string, string>;
  entries: Record<string, ActivityEntry[]>;
  creating: boolean;
  help: boolean;
  palette: boolean;
  palettePages: string[];
  target: string | null;
  offered: readonly Issue[];
  quick: QuickChange | undefined;
  quickOpen: boolean;
  said: string;
}

interface TrackerProps {
  initial?: Partial<Place>;
  issues?: Issue[];
  load?: Load;
}

const cardOf = (issue: Issue) => ({
  id: issue.id,
  label: issue.title,
  column: issue.status,
  issue,
});

const columnsIn = (allowed: readonly string[]) =>
  stages
    .filter((status) => allowed.includes(status))
    .map((status) => ({ id: status, label: status }));

const targetCommands = (target: string) => ({
  type: "group" as const,
  label: target,
  items: fieldNames.map((field) => ({
    value: field,
    label: `Change ${field}`,
    shortcut: fields[field].key,
    items: fields[field].options.map((option) => ({ value: `${field}:${option}`, label: option })),
  })),
});

const commandsFor = (target: string | null, offered: readonly Issue[]): CommandPaletteData => [
  ...(target === null ? [] : [targetCommands(target)]),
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
    items: offered.map((issue) => ({
      value: issue.id,
      label: issue.title,
      keywords: [issue.id],
    })),
  },
];

const createTracker = ({
  initial = {},
  issues: given = [...firstIssues, ...meridianIssues],
  load = "ready",
}: TrackerProps) => {
  const original = new Map(given.map((issue) => [issue.id, issue]));
  const store = createHashStore<TrackerState>({
    issues: given,
    load,
    drafts: {},
    entries: {},
    creating: false,
    help: false,
    palette: false,
    palettePages: [],
    target: null,
    offered: [],
    quick: undefined,
    quickOpen: false,
    said: "",
  });
  const { get, set } = store;
  const projectParam = store.param("project", urlText("CUL"));
  const viewParam = store.param("view", urlText(initial.view ?? "active"));
  const layoutParam = store.param("layout", urlText(initial.layout ?? "list"));
  const openId = store.param("issue", urlText(initial.issue ?? null));
  const queryParam = store.param("q", urlText(initial.query ?? ""));
  const filters = store.param("filter", {
    ...urlFilters,
    parse: (raw) => (raw === null ? [...(initial.filters ?? [])] : urlFilters.parse(raw)),
  });
  const quickMenu = createMenuController();
  let returnTo: { id: string; at: number } | undefined;

  const project = () =>
    projects.find((entry) => entry.value === projectParam.read())?.value ?? projects[0]!.value;
  const view = () => views.find((entry) => entry.value === viewParam.read()) ?? views[0];
  const layout = (): Layout => (layoutParam.read() === "board" ? "board" : "list");
  const query = () => queryParam.read() ?? "";

  const issuesOf = cached((all: readonly Issue[], prefix: string) =>
    all.filter((issue) => issue.id.startsWith(`${prefix}-`)),
  );
  const issues = () => issuesOf(get().issues, project());
  const find = cached(
    (
      all: readonly Issue[],
      { statuses: allowed }: { statuses: readonly string[] },
      text: string,
      wanted: ReturnType<typeof filters.read>,
    ) =>
      all.filter(
        (issue) =>
          allowed.includes(issue.status) &&
          matchesFilters((key) => issue[key as keyof Issue], wanted) &&
          (issue.title.toLowerCase().includes(text) || issue.id.toLowerCase().includes(text)),
      ),
  );
  const keepShown = keepingItems<Issue>();
  const shown = () =>
    keepShown(find(issues(), view(), query().trim().toLowerCase(), filters.read()));
  const listBase = (chosen = project()) =>
    hashLink({
      project: chosen,
      view: view().value,
      layout: layout(),
      q: query(),
      filter: urlFilters.serialize(filters.read()),
    });
  const keepers = new Map(statuses.map((status) => [status, keepingItems<Issue>()]));
  const listOf = cached((found: readonly Issue[], text: string, base: string) => ({
    query: text,
    base,
    groups: statuses
      .map((status) => ({
        status,
        issues: keepers.get(status)!(found.filter((issue) => issue.status === status)),
      }))
      .filter((group) => group.issues.length > 0),
  }));
  const list = () => listOf(shown(), query(), listBase());
  const columnsOf = cached(columnsIn);
  const commandsOf = cached(commandsFor);
  const columns = () => columnsOf(view().statuses);
  const cardsOf = cached((found: readonly Issue[]) => found.map(cardOf));
  const ordered = () =>
    layout() === "board"
      ? columns().flatMap(({ id }) => shown().filter((issue) => issue.status === id))
      : list().groups.flatMap((group) => group.issues);
  const elementOf = (id: string) =>
    layout() === "board"
      ? document.querySelector<HTMLElement>(`[data-card="${id}"] > .culmen-board__handle`)
      : document.getElementById(rowId(id));
  const open = () => issues().find((issue) => issue.id === openId.read());

  const focusedIssue = () => {
    const row = document.activeElement?.closest<HTMLElement>("[data-issue], [data-card]");
    return row?.dataset["issue"] ?? row?.dataset["card"] ?? open()?.id ?? null;
  };

  const rowToFocus = () => {
    if (!returnTo) return null;
    const { id, at } = returnTo;
    const inOrder = ordered();
    if (id === openId.read() && !inOrder.some((issue) => issue.id === id))
      return document.getElementById("issue-title");
    const next =
      inOrder.find((issue) => issue.id === id) ?? inOrder[Math.min(at, inOrder.length - 1)];
    return next ? elementOf(next.id) : null;
  };

  const withEntry = (id: string, entry: ActivityEntry) => ({
    entries: { ...get().entries, [id]: [...(get().entries[id] ?? []), entry] },
  });

  const edit = (id: string, field: Field, value: string) => {
    const issue = issues().find((entry) => entry.id === id);
    if (!issue || issue[field] === value) return;
    returnTo = { id, at: ordered().findIndex((entry) => entry.id === id) };
    const change = `${fields[field].label} changed to ${value}`;
    set({
      said: `${id}: ${change}`,
      issues: get().issues.map((entry) => (entry === issue ? { ...issue, [field]: value } : entry)),
      ...withEntry(id, { title: change, time: "Now" }),
    });
  };

  const openPalette = (page?: Field) => {
    returnTo = undefined;
    set({
      target: focusedIssue(),
      palettePages: page ? [page] : [],
      palette: true,
      offered: issues(),
    });
  };

  return {
    ...store,
    quickMenu,
    openId,
    queryParam,
    filters,
    project,
    view,
    layout,
    query,
    issues,
    shown,
    list,
    listBase,
    columns,
    cards: () => cardsOf(shown()),
    open,
    focusedIssue,
    edit,
    openPalette,
    commands: () => commandsOf(get().target, get().offered),
    setLayout: ([next]: readonly string[]) => layoutParam.write(next ?? "list"),
    openProject: (next: string) => hashUrl.write(listBase(next).slice(1), "push"),
    clearFilters: () => {
      queryParam.write("");
      filters.write([]);
    },
    historyOf: (id: string): ActivityEntry[] => {
      const issue = original.get(id);
      if (!issue) return [];
      return [
        { title: `${issue.assignee} was assigned`, time: "Mon" },
        { title: `Priority set to ${issue.priority}`, time: "Mon" },
        { title: `Moved to ${issue.status}`, time: "Tue" },
      ];
    },
    move: (step: number) => {
      const inOrder = ordered();
      if (inOrder.length === 0) return;
      const id = openId.read();
      const listed = inOrder.findIndex((issue) => issue.id === id);
      const left = returnTo && returnTo.id === id ? returnTo.at : -1;
      const at = listed < 0 && left >= 0 && step > 0 ? left - 1 : Math.max(listed, left);
      const next = inOrder[Math.min(Math.max(at + step, 0), inOrder.length - 1)]!;
      openId.write(next.id);
      elementOf(next.id)?.focus();
    },
    close: () => {
      const closed = openId.read();
      openId.write(null);
      const next = ordered()[0];
      const row = closed === null ? null : elementOf(closed);
      (row ?? (next && elementOf(next.id)) ?? document.getElementById("main"))?.focus();
    },
    place: ({ card, to, before, after }: BoardChangeDetails["move"]) => {
      const issue = issues().find((entry) => entry.id === card);
      if (!issue) return;
      const status = to as Issue["status"];
      const others = get().issues.filter((entry) => entry !== issue);
      const at =
        before === undefined
          ? others.findIndex((entry) => entry.id === after) + 1
          : others.findIndex((entry) => entry.id === before);
      set({
        said: "",
        issues: others.toSpliced(at, 0, { ...issue, status }),
        ...(status !== issue.status &&
          withEntry(issue.id, { title: `Status changed to ${status}`, time: "Now" })),
      });
    },
    closePalette: () => {
      set({ palette: false });
      requestAnimationFrame(() => rowToFocus()?.focus());
    },
    openQuick: (id: string, field: Field, anchor: HTMLElement) => {
      returnTo = undefined;
      flushSync(() => set({ quick: { id, field, anchor }, quickOpen: true }));
      void quickMenu.open();
    },
    quickFocus: (id: string) => rowToFocus() ?? document.getElementById(rowId(id)),
    keepQuickFocus: () => {
      const id = get().quick?.id;
      if (id && isFocusLost()) elementOf(id)?.focus();
    },
    create: (form: HTMLFormElement) => {
      if (!get().creating) return;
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
      set({
        issues: [issue, ...get().issues],
        creating: false,
        ...withEntry(issue.id, { title: "You created the issue", time: "Now" }),
      });
      openId.write(issue.id);
      const hidden = shown().includes(issue) ? "" : ". This view does not show it";
      set({ said: `Created ${issue.id}${hidden}` });
    },
    comment: (id: string) => {
      const text = get().drafts[id]?.trim();
      if (!text) return;
      set({
        drafts: { ...get().drafts, [id]: "" },
        ...withEntry(id, { title: "You commented", detail: text, time: "Now" }),
      });
    },
    draft: (id: string, text: string) => set({ drafts: { ...get().drafts, [id]: text } }),
    act: (value: string) => {
      const [field, choice] = value.split(":") as [Field, string];
      const { target } = get();
      if (field in fields && choice && target) edit(target, field, choice);
      else if (value === "create") set({ creating: true });
      else if (value === "shortcuts") set({ help: true });
      else if (value.startsWith("view:")) {
        viewParam.write(value.slice(5));
        openId.write(null);
      } else openId.write(value);
    },
  };
};

type TrackerModel = ReturnType<typeof createTracker>;

interface TrackerPart {
  tracker: TrackerModel;
}

const LinkBase = createContext("");

const issueLink = (base: string, id: string) => `${base}&issue=${id}`;

function StatusIcon({ status }: { status: Issue["status"] }) {
  const { name, color } = statusIcon[status];
  return <Icon icon={name} size="sm" style={{ color, flex: "none" }} decorative />;
}

function FieldShortcut({ tracker, field }: TrackerPart & { field: Field }) {
  useShortcut(fields[field].key, () => tracker.openPalette(field), {
    when: () => tracker.focusedIssue() !== null && listClosed(),
    description: `Change the ${field} of the issue`,
  });
  return null;
}

function ListShortcuts({
  tracker,
  filter,
}: TrackerPart & { filter: RefObject<HTMLElement | null> }) {
  useShortcut("j", () => tracker.move(1), {
    repeat: true,
    when: listClosed,
    description: "Open the next issue",
  });
  useShortcut("k", () => tracker.move(-1), {
    repeat: true,
    when: listClosed,
    description: "Open the previous issue",
  });
  useShortcut("/", () => filter.current?.querySelector("input")?.focus(), {
    when: listClosed,
    description: "Filter issues",
  });
  useShortcut("c", () => tracker.set({ creating: true }), {
    when: listClosed,
    description: "Create an issue",
  });
  return null;
}

function ScreenShortcuts({ tracker }: TrackerPart) {
  useShortcut("?", () => tracker.set({ help: true }), {
    when: listClosed,
    description: "Show keyboard shortcuts",
  });
  useShortcut("escape", tracker.close, {
    when: () => tracker.openId.read() !== null,
    description: "Close the open issue",
  });
  return null;
}

function Frame({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useUrlState("collapsed", urlFlag, settings);
  return (
    <Sidebar.Provider
      open={!collapsed}
      onOpenChange={(expanded) => setCollapsed(!expanded)}
      style={{
        fontFamily: "var(--culmen-font-family-text)",
        color: "var(--culmen-color-fg-default)",
      }}
    >
      {children}
    </Sidebar.Provider>
  );
}

function ProjectSwitcher({ tracker }: TrackerPart) {
  const project = useScreen(tracker, tracker.project);
  return (
    <ScopeSwitcher
      label="Project"
      scopes={projects}
      value={project}
      onValueChange={tracker.openProject}
    />
  );
}

function ViewLinks({ tracker }: TrackerPart) {
  const project = useScreen(tracker, tracker.project);
  const layout = useScreen(tracker, tracker.layout);
  const view = useScreen(tracker, tracker.view);
  return (
    <Sidebar.Menu>
      {views.map((entry) => (
        <Sidebar.MenuItem key={entry.value}>
          <Sidebar.MenuLink
            href={hashLink({ project, view: entry.value, layout })}
            current={view === entry}
            icon={<Icon icon={entry.icon} decorative />}
          >
            {entry.label}
          </Sidebar.MenuLink>
        </Sidebar.MenuItem>
      ))}
    </Sidebar.Menu>
  );
}

function ViewTitle({ tracker }: TrackerPart) {
  const view = useScreen(tracker, tracker.view);
  return (
    <Heading level={1} size="md" style={{ flex: "1 0 auto" }}>
      {view.label}
    </Heading>
  );
}

function QueryField({ tracker }: TrackerPart) {
  const query = useScreen(tracker, tracker.query);
  return (
    <InputGroup
      label={<VisuallyHidden>Filter issues</VisuallyHidden>}
      start={<Icon icon="search" decorative />}
      type="search"
      placeholder="Filter by title or id"
      aria-keyshortcuts="/"
      value={query}
      onValueChange={(next) => tracker.queryParam.write(next)}
    />
  );
}

function LayoutSwitch({ tracker }: TrackerPart) {
  const layout = useScreen(tracker, tracker.layout);
  return (
    <ToggleGroup
      aria-label="Layout"
      value={[layout]}
      deselectable={false}
      onValueChange={tracker.setLayout}
    >
      <Toggle value="list" aria-label="List">
        <Icon icon="list" decorative />
      </Toggle>
      <Toggle value="board" aria-label="Board">
        <Icon icon="kanban" decorative />
      </Toggle>
    </ToggleGroup>
  );
}

function Filters({ tracker }: TrackerPart) {
  const filters = useScreen(tracker, tracker.filters.read);
  const count = useScreen(tracker, () =>
    tracker.get().load === "ready" ? tracker.shown().length : undefined,
  );
  return (
    <FilterBar
      aria-label="Issue filters"
      fields={filterFields}
      filters={filters}
      onFiltersChange={(next) => tracker.filters.write(next)}
      resultCount={count}
      style={{ padding: "0.5rem 1rem", borderBlockEnd: border }}
    />
  );
}

function Panes({ tracker, children }: TrackerPart & { children: ReactNode }) {
  const isOpen = useScreen(tracker, () => tracker.open() !== undefined);
  return (
    <SplitView.Root
      open={isOpen}
      style={{ "--culmen-split-view-list-size": "calc(100% - 30rem)" } as CSSProperties}
    >
      {children}
    </SplitView.Root>
  );
}

function IssuesLoading() {
  return (
    <Stack gap="4" role="status" aria-label="Loading the issues" style={{ padding: "1rem 0" }}>
      <>
        {[1, 2, 3, 4, 5, 6].map((line) => (
          <Skeleton key={line} shape="text" />
        ))}
      </>
    </Stack>
  );
}

function IssuesFailed({ tracker }: TrackerPart) {
  return (
    <Alert.Root variant="danger" style={{ marginBlockStart: "0.5rem" }}>
      <Alert.Title>The issues did not load</Alert.Title>
      <Alert.Description>
        <Stack gap="2" align="start">
          The server did not answer. Nothing was changed.
          <Button
            variant="outline"
            size="sm"
            startIcon="refresh"
            onClick={() => tracker.set({ load: "ready" })}
          >
            Try again
          </Button>
        </Stack>
      </Alert.Description>
    </Alert.Root>
  );
}

function NoIssues({ tracker }: TrackerPart) {
  const hasIssues = useScreen(tracker, () => tracker.issues().length > 0);
  return (
    <Empty.Root>
      <Empty.Title level={2}>No issues here</Empty.Title>
      <Empty.Description>
        {hasIssues
          ? "No issue matches this view and filter."
          : "Create the first issue and it shows up in this list."}
      </Empty.Description>
      <Empty.Actions>
        {hasIssues ? (
          <Button variant="outline" onClick={tracker.clearFilters}>
            Clear the filters
          </Button>
        ) : (
          <Button startIcon="add" onClick={() => tracker.set({ creating: true })}>
            New issue
          </Button>
        )}
      </Empty.Actions>
    </Empty.Root>
  );
}

const cardContent = ({ issue }: { issue: Issue }) => (
  <>
    <Text tone="muted" size="sm">
      {issue.id}
    </Text>
    <Badge variant={priorityVariant[issue.priority]}>{issue.priority}</Badge>
    <Avatar.Root size="sm" aria-label={issue.assignee} style={{ marginInlineStart: "auto" }}>
      <Avatar.Fallback>{initials(issue.assignee)}</Avatar.Fallback>
    </Avatar.Root>
  </>
);

function IssueBoard({ tracker }: TrackerPart) {
  const view = useScreen(tracker, tracker.view);
  const columns = useScreen(tracker, tracker.columns);
  const cards = useScreen(tracker, tracker.cards);
  const base = useScreen(tracker, tracker.listBase);
  const openId = useScreen(tracker, tracker.openId.read);
  return (
    <Board
      aria-label={view.label}
      headingLevel={2}
      columns={columns}
      cards={cards}
      onCardsChange={(_, details) => tracker.place(details.move)}
      cardHref={(card) => issueLink(base, card.id)}
      current={openId ?? undefined}
      style={{ blockSize: "100%" }}
    >
      {cardContent}
    </Board>
  );
}

interface QuickButtonProps extends TrackerPart {
  issue: Issue;
  field: Field;
  isOpen: boolean;
  children: ReactNode;
}

function QuickButton({ tracker, issue, field, isOpen, children }: QuickButtonProps) {
  return (
    <Button
      variant="ghost"
      size="sm"
      tabIndex={-1}
      style={
        {
          "--culmen-button-padding": "var(--culmen-space-1-5)",
          minInlineSize: "var(--culmen-button-height)",
        } as CSSProperties
      }
      aria-label={field === "assignee" ? undefined : fieldLabel(issue, field)}
      aria-haspopup="menu"
      aria-expanded={isOpen}
      aria-keyshortcuts={fields[field].key}
      onClick={(event) => tracker.openQuick(issue.id, field, event.currentTarget)}
    >
      {children}
    </Button>
  );
}

const IssueName = memo(function IssueName({ id, title }: { id: string; title: string }) {
  return (
    <>
      <Text tone="muted" style={{ flex: "0 0 4.25rem" }}>
        {id}
      </Text>
      <Text truncate>{title}</Text>
    </>
  );
});

function IssueLink({ tracker, id, title }: TrackerPart & { id: string; title: string }) {
  const isCurrent = useScreen(tracker, () => tracker.openId.read() === id);
  return (
    <a
      id={rowId(id)}
      className="culmen-link-list__link"
      href={issueLink(use(LinkBase), id)}
      aria-current={isCurrent ? "true" : undefined}
    >
      <IssueName id={id} title={title} />
    </a>
  );
}

const IssueRow = memo(function IssueRow({ tracker, issue }: TrackerPart & { issue: Issue }) {
  const { id, title, status, priority, assignee } = issue;
  const changing = useScreen(tracker, () => {
    const { quick, quickOpen } = tracker.get();
    return quickOpen && quick?.id === id ? quick.field : null;
  });
  return (
    <li
      className="culmen-link-list__item"
      data-issue={id}
      style={{
        display: "grid",
        gridTemplateColumns: "auto minmax(0, 1fr) auto auto",
        alignItems: "center",
      }}
    >
      <QuickButton tracker={tracker} issue={issue} field="status" isOpen={changing === "status"}>
        <StatusIcon status={status} />
      </QuickButton>
      <IssueLink tracker={tracker} id={id} title={title} />
      <QuickButton
        tracker={tracker}
        issue={issue}
        field="priority"
        isOpen={changing === "priority"}
      >
        <Badge variant={priorityVariant[priority]}>{priority}</Badge>
      </QuickButton>
      <QuickButton
        tracker={tracker}
        issue={issue}
        field="assignee"
        isOpen={changing === "assignee"}
      >
        <Avatar.Root size="sm" aria-label={fieldLabel(issue, "assignee")}>
          <Avatar.Fallback>{initials(assignee)}</Avatar.Fallback>
        </Avatar.Root>
      </QuickButton>
    </li>
  );
});

interface IssueGroupProps extends TrackerPart {
  status: Issue["status"];
  issues: readonly Issue[];
}

const IssueGroup = memo(function IssueGroup({ tracker, status, issues }: IssueGroupProps) {
  return (
    <section aria-labelledby={groupId(status)}>
      <Heading
        id={groupId(status)}
        level={2}
        size="sm"
        style={{
          ...muted,
          position: "sticky",
          insetBlockStart: "-0.5rem",
          zIndex: 1,
          padding: "0.75rem 0 0.25rem",
          background: "var(--culmen-color-bg-canvas)",
        }}
      >
        <span style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <StatusIcon status={status} />
          {status} · {issues.length}
        </span>
      </Heading>
      <LinkList.Root virtual>
        <>
          {issues.map((issue) => (
            <IssueRow key={issue.id} tracker={tracker} issue={issue} />
          ))}
        </>
      </LinkList.Root>
    </section>
  );
});

function IssueList({ tracker }: TrackerPart) {
  const newest = useScreen(tracker, tracker.list);
  const late = useDeferredValue(newest);
  const { base, groups } = newest.query === late.query ? newest : late;
  return (
    <LinkBase value={base}>
      {groups.map(({ status, issues }) => (
        <IssueGroup key={status} tracker={tracker} status={status} issues={issues} />
      ))}
    </LinkBase>
  );
}

function ShownIssues({ tracker }: TrackerPart) {
  const load = useScreen(tracker, () => tracker.get().load);
  const layout = useScreen(tracker, tracker.layout);
  const isEmpty = useScreen(tracker, () => tracker.shown().length === 0);
  if (load === "loading") return <IssuesLoading />;
  if (load === "failed") return <IssuesFailed tracker={tracker} />;
  if (isEmpty) return <NoIssues tracker={tracker} />;
  return layout === "board" ? <IssueBoard tracker={tracker} /> : <IssueList tracker={tracker} />;
}

function IssuesPane({ tracker }: TrackerPart) {
  const isLoading = useScreen(tracker, () => tracker.get().load === "loading");
  return (
    <SplitView.List
      aria-busy={isLoading ? "true" : undefined}
      style={{ padding: "0.5rem 1rem", scrollPaddingBlockStart: "2.5rem" }}
    >
      <ShownIssues tracker={tracker} />
    </SplitView.List>
  );
}

const IssueActivity = memo(function IssueActivity({ tracker, id }: TrackerPart & { id: string }) {
  const added = useScreen(tracker, () => tracker.get().entries[id]);
  return (
    <ActivityLog
      aria-label="Issue activity"
      entries={[...tracker.historyOf(id), ...(added ?? [])]}
    />
  );
});

const CommentForm = memo(function CommentForm({ tracker, id }: TrackerPart & { id: string }) {
  const draft = useScreen(tracker, () => tracker.get().drafts[id] ?? "");
  return (
    <form
      style={{ display: "grid", gap: "0.5rem", justifyItems: "end" }}
      onSubmit={(event) => {
        event.preventDefault();
        tracker.comment(id);
      }}
    >
      <div style={{ inlineSize: "100%" }}>
        <TextArea
          label="Comment"
          name="comment"
          rows={3}
          submitShortcut="mod+enter"
          value={draft}
          onValueChange={(text) => tracker.draft(id, text)}
        />
      </div>
      <Button type="submit" size="sm">
        Comment
      </Button>
    </form>
  );
});

function OpenIssue({ tracker }: TrackerPart) {
  const issue = useScreen(tracker, tracker.open);
  if (!issue) return null;
  const { id, title, status, priority, assignee, summary } = issue;
  return (
    <SplitView.Detail>
      <section
        aria-labelledby="issue-title"
        style={{
          display: "grid",
          gridTemplateRows: "auto minmax(0, 1fr)",
          gridTemplateColumns: "minmax(0, 1fr)",
          blockSize: "100%",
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
              <StatusIcon status={status} />
              <Text tone="muted">{id}</Text>
            </Stack>
            <Heading id="issue-title" tabIndex={-1} level={2} size="lg">
              {title}
            </Heading>
          </Stack>
          <ShortcutButton
            keys="escape"
            variant="ghost"
            size="sm"
            icon="close"
            aria-label="Close"
            onClick={tracker.close}
          />
        </Stack>
        <Stack gap="4" style={{ padding: "0.5rem 1rem 1rem", overflow: "auto" }}>
          {summary && <Text as="p">{summary}</Text>}
          <Grid columns="2">
            <NativeSelect
              label="Status"
              value={status}
              onValueChange={(value) => tracker.edit(id, "status", value)}
              items={statuses}
            />
            <NativeSelect
              label="Priority"
              value={priority}
              onValueChange={(value) => tracker.edit(id, "priority", value)}
              items={priorities}
            />
          </Grid>
          <NativeSelect
            label="Assignee"
            value={assignee}
            onValueChange={(value) => tracker.edit(id, "assignee", value)}
            items={people}
          />
          <IssueActivity tracker={tracker} id={id} />
          <CommentForm tracker={tracker} id={id} />
        </Stack>
      </section>
    </SplitView.Detail>
  );
}

function Announcement({ tracker }: TrackerPart) {
  const said = useScreen(tracker, () => tracker.get().said);
  return (
    <LiveRegion>
      <VisuallyHidden>{said}</VisuallyHidden>
    </LiveRegion>
  );
}

function QuickMenu({ tracker }: TrackerPart) {
  const quick = useScreen(tracker, () => tracker.get().quick);
  const value = useScreen(tracker, () => {
    const issue = tracker.issues().find(({ id }) => id === tracker.get().quick?.id);
    return issue && quick ? issue[quick.field] : "";
  });
  return (
    <Menu.Root
      controller={tracker.quickMenu}
      onOpenChange={(next) => {
        if (!next) tracker.set({ quickOpen: false });
      }}
      onOpenChangeComplete={(next) => {
        if (!next) tracker.keepQuickFocus();
      }}
    >
      {quick && (
        <Menu.Content
          anchor={quick.anchor}
          aria-label={`${fields[quick.field].label} of ${quick.id}`}
          finalFocus={() => tracker.quickFocus(quick.id)}
        >
          <Menu.RadioGroup
            value={value}
            onValueChange={(next) => tracker.edit(quick.id, quick.field, next)}
          >
            {fields[quick.field].options.map((option) => (
              <Menu.RadioItem key={option} value={option} closeOnSelect>
                {option}
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
        </Menu.Content>
      )}
    </Menu.Root>
  );
}

function Commands({ tracker }: TrackerPart) {
  const open = useScreen(tracker, () => tracker.get().palette);
  const pages = useScreen(tracker, () => tracker.get().palettePages);
  const target = useScreen(tracker, () => tracker.get().target);
  return (
    <CommandPalette
      shortcut="mod+k"
      open={open}
      pages={pages}
      placeholder={pages[0] === undefined ? "Search commands" : `Change ${pages[0]} of ${target}`}
      onPagesChange={(palettePages) => tracker.set({ palettePages })}
      onOpenChange={(next) => (next ? tracker.openPalette() : tracker.closePalette())}
      onAction={tracker.act}
      items={useScreen(tracker, tracker.commands)}
    />
  );
}

function NewIssue({ tracker }: TrackerPart) {
  const open = useScreen(tracker, () => tracker.get().creating);
  return (
    <Dialog.Root open={open} onOpenChange={(creating) => tracker.set({ creating })}>
      <Dialog.Content>
        <Dialog.Title>New issue</Dialog.Title>
        <Dialog.Description>It is added to the top of Todo.</Dialog.Description>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            tracker.create(event.currentTarget);
          }}
        >
          <Dialog.Body>
            <TextField label="Title" name="title" pattern=".*\S.*" required />
            <NativeSelect
              label="Priority"
              name="priority"
              defaultValue="Medium"
              items={priorities}
            />
            <NativeSelect label="Assignee" name="assignee" items={people} />
          </Dialog.Body>
          <Dialog.Actions>
            <Dialog.Close variant="outline">Cancel</Dialog.Close>
            <Button type="submit">Create issue</Button>
          </Dialog.Actions>
        </form>
      </Dialog.Content>
    </Dialog.Root>
  );
}

function Help({ tracker }: TrackerPart) {
  const open = useScreen(tracker, () => tracker.get().help);
  return (
    <Dialog.Root open={open} onOpenChange={(help) => tracker.set({ help })}>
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

function Tracker(props: TrackerProps) {
  const [tracker] = useState(() => createTracker(props));
  const filter = useRef<HTMLDivElement>(null);
  useEffect(() => clearHash, []);

  return (
    <AppShell.Root>
      <ListShortcuts tracker={tracker} filter={filter} />
      {fieldNames.map((field) => (
        <FieldShortcut key={field} tracker={tracker} field={field} />
      ))}
      <ScreenShortcuts tracker={tracker} />
      <Frame>
        <Sidebar.Root collapsible="icon">
          <Sidebar.Header>
            <ProjectSwitcher tracker={tracker} />
          </Sidebar.Header>
          <Sidebar.Content>
            <Sidebar.Group label="Issues">
              <ViewLinks tracker={tracker} />
            </Sidebar.Group>
          </Sidebar.Content>
          <Sidebar.Rail />
        </Sidebar.Root>
        <Sidebar.Inset
          id="main"
          tabIndex={-1}
          style={{
            display: "grid",
            gridTemplateRows: "auto auto minmax(0, 1fr)",
            gridTemplateColumns: "minmax(0, 1fr)",
            blockSize: "100dvh",
          }}
        >
          <Stack
            as="header"
            direction="row"
            align="center"
            gap="3"
            wrap
            style={{ padding: "0.5rem 1rem", borderBlockEnd: border }}
          >
            <Sidebar.Trigger />
            <ViewTitle tracker={tracker} />
            <div ref={filter} style={{ flex: "0 1 16rem" }}>
              <QueryField tracker={tracker} />
            </div>
            <LayoutSwitch tracker={tracker} />
            <ShortcutButton
              keys="mod+k"
              variant="outline"
              icon="search"
              aria-label="Search"
              onClick={() => tracker.openPalette()}
            />
            <ShortcutButton
              keys="c"
              startIcon="add"
              onClick={() => tracker.set({ creating: true })}
            >
              New issue
            </ShortcutButton>
            <IconButton
              icon="help"
              aria-label="Keyboard shortcuts"
              aria-keyshortcuts="?"
              onClick={() => tracker.set({ help: true })}
            />
          </Stack>
          <Filters tracker={tracker} />
          <Panes tracker={tracker}>
            <IssuesPane tracker={tracker} />
            <OpenIssue tracker={tracker} />
          </Panes>
        </Sidebar.Inset>
        <Announcement tracker={tracker} />
        <QuickMenu tracker={tracker} />
        <Commands tracker={tracker} />
        <NewIssue tracker={tracker} />
        <Help tracker={tracker} />
      </Frame>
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
