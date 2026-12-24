import "@culmen/css/app-shell.css";
import "@culmen/css/badge.css";
import "@culmen/css/button.css";
import "@culmen/css/change-review.css";
import "@culmen/css/data-grid.css";
import "@culmen/css/filter-bar.css";
import "@culmen/css/heading.css";
import "@culmen/css/live-region.css";
import "@culmen/css/native-select.css";
import "@culmen/css/stack.css";
import "@culmen/css/text.css";
import "@culmen/css/toggle.css";
import "@culmen/css/toggle-group.css";
import "@culmen/css/visually-hidden.css";
import {
  arrangementKey,
  changedOnly,
  columns as orderColumns,
  filterFields,
  firstViews,
  groupings,
  openOrders,
  showChange,
  statusVariant,
  type Arrangement,
  type Order,
  type Place,
  type SavedView,
  type Shown,
  type Status,
} from "@culmen/conformance/samples/data-workspace";
import { clearHash } from "@culmen/conformance/samples/hash-url";
import { blocks } from "@culmen/core";
import { connectWebMcp } from "@culmen/core/adapters/webmcp";
import type { DataTableSort } from "@culmen/core/data-table";
import {
  createOperator,
  defineAction,
  type AppState,
  type Operator,
} from "@culmen/core/engines/bridge";
import { offerGrid } from "@culmen/core/engines/grid";
import { isWaiting, type StagedChange } from "@culmen/core/engines/operate";
import type { GridFilter } from "@culmen/core/filter";
import { urlFilters, urlSort, urlText } from "@culmen/core/url-state";
import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { AppShell } from "../app-shell/index.ts";
import { Badge } from "../badge/badge.tsx";
import { Button } from "../button/button.tsx";
import { ChangeReview } from "../change-review/change-review.tsx";
import { DataGrid, type DataGridColumnProps } from "../data-grid/index.ts";
import { FilterBar } from "../filter-bar/filter-bar.tsx";
import { Heading } from "../heading/heading.tsx";
import { LiveRegion } from "../live-region/live-region.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { Stack } from "../stack/stack.tsx";
import { Text } from "../text/text.tsx";
import { ToggleGroup } from "../toggle-group/toggle-group.tsx";
import { Toggle } from "../toggle/toggle.tsx";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";
import { createHashStore } from "./hash-store.ts";
import { cached, useScreen } from "./screen-store.ts";

const columns = orderColumns.map((column): DataGridColumnProps<Order> =>
  column.key === "status"
    ? {
        ...column,
        cell: (value) => <Badge variant={statusVariant[value as Status]}>{String(value)}</Badge>,
      }
    : column,
);

const edge = "var(--culmen-space-4)";

interface WorkspaceState {
  views: readonly SavedView[];
  waiting: readonly StagedChange[];
  said: string;
}

const createWorkspace = (initial: Partial<Place>) => {
  const { source, staged } = openOrders();
  const store = createHashStore<WorkspaceState>({ views: firstViews, waiting: [], said: "" });
  const { get, set } = store;
  const viewParam = store.param("view", urlText(initial.view ?? "all"));
  const filters = store.param("filter", changedOnly(urlFilters, initial.filters));
  const sort = store.param("sort", changedOnly(urlSort, initial.sort));
  const group = store.param("group", changedOnly(urlText(), initial.groupBy));
  let switcher: HTMLElement | null = null;
  let operator: Operator | undefined;

  const view = () => {
    const { views } = get();
    return views.find(({ value }) => value === viewParam.read()) ?? views[0]!;
  };
  const arrange = cached(
    (
      saved: SavedView,
      ruled: readonly GridFilter[] | undefined,
      sorted: DataTableSort | null | undefined,
      grouped: string | null | undefined,
    ): Arrangement => ({
      filters: ruled ?? saved.filters,
      sorts: sorted === undefined ? saved.sorts : sorted ? [sorted] : [],
      groupBy: grouped === undefined ? saved.groupBy : grouped || null,
    }),
  );
  const shown = () => arrange(view(), filters.read(), sort.read(), group.read());
  const isDifferent = cached(
    (arrangement: Arrangement, saved: SavedView) =>
      arrangementKey(arrangement) !== arrangementKey(saved),
  );
  const isChanged = () => isDifferent(shown(), view());
  const count = cached(
    (arrangement: Arrangement) => source.query({ ...arrangement, offset: 0, limit: 0 }).total,
  );

  const showSaved = () => {
    filters.write(undefined);
    sort.write(undefined);
    group.write(undefined);
  };
  const finish = (said: string) => {
    showSaved();
    set({ said });
    switcher?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
  };
  const openView = (value: string) => {
    viewParam.write(value);
    showSaved();
    set({ said: "" });
  };
  const savedView = (value: string): Shown => {
    const { filters: ruled, sorts, groupBy } = get().views.find((entry) => entry.value === value)!;
    return { view: value, filters: ruled, sorts, groupBy };
  };
  const arrangementState: AppState<Shown> = {
    key: "view",
    label: "View",
    read: () => ({ view: view().value, ...shown() }),
    write: ({ view: next, ...arranged }) => {
      const saved = get().views.find(({ value }) => value === next)!;
      openView(next);
      if (arrangementKey(arranged) === arrangementKey(saved)) return;
      filters.write([...arranged.filters]);
      sort.write(arranged.sorts[0] ?? null);
      group.write(arranged.groupBy ?? "");
    },
  };

  return {
    ...store,
    source,
    staged,
    view,
    shown,
    isChanged,
    total: () => count(shown()),
    openView,
    attachSwitcher: (element: HTMLElement | null) => {
      switcher = element;
    },
    setFilters: (next: GridFilter[]) => {
      filters.write(next);
      set({ said: "" });
    },
    setSort: (next: DataTableSort | null) => {
      sort.write(next);
      set({ said: "" });
    },
    setGroup: (key: string) => {
      group.write(key);
      set({ said: "" });
    },
    save: () => {
      const { value, label } = view();
      const arrangement = shown();
      set({
        views: get().views.map((entry) =>
          entry.value === value ? { ...entry, ...arrangement } : entry,
        ),
      });
      finish(`${label} is saved`);
    },
    reset: () => finish(`${view().label} is back to how it was saved`),
    keep: (ids: readonly string[]) => void operator!.changes.keep(ids),
    undo: (ids: readonly string[]) => void operator!.changes.undo(ids),
    connect: () => {
      const made = createOperator();
      const { changes, offer, destroy } = made;
      operator = made;
      changes.subscribe(() => set({ waiting: changes.changes().filter(isWaiting) }));
      const { showView, groupBy } = blocks["data-workspace"].actions;
      offer({
        showView: defineAction(
          {
            ...showView,
            inputs: {
              view: {
                ...showView.inputs.view,
                type: "option",
                options: ["all", "to-ship", "late"],
              },
            },
          },
          (inputs, { change }) => change(arrangementState, savedView(inputs.view)),
        ),
        groupBy: defineAction(
          {
            ...groupBy,
            inputs: {
              key: {
                ...groupBy.inputs.key,
                type: "option",
                options: groupings.map(({ value }) => value),
              },
            },
          },
          ({ key }, { change }) =>
            change(arrangementState, { ...arrangementState.read(), groupBy: key || null }),
        ),
        ...offerGrid({ source, columns, staged, view: arrangementState }),
      });
      connectWebMcp(made);
      return destroy;
    },
  };
};

interface WorkspaceProps {
  workspace: ReturnType<typeof createWorkspace>;
}

function ViewSwitcher({ workspace }: WorkspaceProps) {
  const views = useScreen(workspace, () => workspace.get().views);
  const value = useScreen(workspace, () => workspace.view().value);
  return (
    <div ref={workspace.attachSwitcher}>
      <ToggleGroup
        aria-label="Saved views"
        value={[value]}
        deselectable={false}
        onValueChange={([next]: string[]) => {
          if (next !== undefined) workspace.openView(next);
        }}
      >
        <>
          {views.map((entry) => (
            <Toggle key={entry.value} variant="outline" value={entry.value}>
              {entry.label}
            </Toggle>
          ))}
        </>
      </ToggleGroup>
    </div>
  );
}

function ViewChanged({ workspace }: WorkspaceProps) {
  if (!useScreen(workspace, workspace.isChanged)) return null;
  return (
    <Stack direction="row" align="center" gap="2" wrap>
      <Text tone="muted">View changed</Text>
      <Button variant="outline" size="sm" onClick={workspace.save}>
        Save view
      </Button>
      <Button variant="ghost" size="sm" onClick={workspace.reset}>
        Reset view
      </Button>
    </Stack>
  );
}

function AgentChanges({ workspace }: WorkspaceProps) {
  const waiting = useScreen(workspace, () => workspace.get().waiting);
  if (waiting.length === 0) return null;
  return (
    <ChangeReview
      changes={waiting}
      format={showChange}
      onKeep={workspace.keep}
      onUndo={workspace.undo}
    />
  );
}

function Groups({ workspace }: WorkspaceProps) {
  return (
    <NativeSelect
      label={<VisuallyHidden>Groups</VisuallyHidden>}
      size="sm"
      value={useScreen(workspace, () => workspace.shown().groupBy ?? "")}
      items={groupings}
      onValueChange={workspace.setGroup}
    />
  );
}

function OrderFilters({ workspace }: WorkspaceProps) {
  return (
    <FilterBar
      aria-label="Order filters"
      fields={filterFields}
      filters={useScreen(workspace, () => workspace.shown().filters)}
      resultCount={useScreen(workspace, workspace.total)}
      style={{ flex: "1 1 16rem", minInlineSize: 0 }}
      onFiltersChange={workspace.setFilters}
    />
  );
}

function Orders({ workspace }: WorkspaceProps) {
  const label = useScreen(workspace, () => workspace.view().label);
  const { filters, sorts, groupBy } = useScreen(workspace, workspace.shown);
  return (
    <DataGrid
      aria-label={`Orders, ${label}`}
      source={workspace.source}
      columns={columns}
      staged={workspace.staged}
      filters={filters}
      sort={sorts[0] ?? null}
      groupBy={groupBy}
      empty="No order matches these filters."
      onSortChange={workspace.setSort}
    />
  );
}

function Announcement({ workspace }: WorkspaceProps) {
  const said = useScreen(workspace, () =>
    workspace.isChanged() ? `You changed the view ${workspace.view().label}` : workspace.get().said,
  );
  return <LiveRegion>{said}</LiveRegion>;
}

interface DataWorkspaceProps {
  initial?: Partial<Place>;
  offered?: boolean;
}

function DataWorkspace({ initial = {}, offered = false }: DataWorkspaceProps) {
  const [workspace] = useState(() => createWorkspace(initial));
  useEffect(() => clearHash, []);
  useEffect(() => (offered ? workspace.connect() : undefined), [workspace, offered]);
  return (
    <AppShell.Root>
      <div
        style={{
          blockSize: "100dvh",
          boxSizing: "border-box",
          display: "grid",
          gridTemplateRows: "auto minmax(0, 1fr)",
          gridTemplateColumns: "minmax(0, 1fr)",
        }}
      >
        <Stack as="header" gap="3" style={{ padding: `${edge} ${edge} var(--culmen-space-3)` }}>
          <Stack direction="row" align="center" justify="between" gap="3" wrap>
            <Heading level={1} size="xl">
              Orders
            </Heading>
            <Button startIcon="add">New order</Button>
          </Stack>
          <Stack direction="row" align="center" gap="3" wrap>
            <ViewSwitcher workspace={workspace} />
            <ViewChanged workspace={workspace} />
          </Stack>
          <AgentChanges workspace={workspace} />
        </Stack>
        <AppShell.Main
          style={{
            display: "grid",
            gridTemplateRows: "auto minmax(18rem, 1fr)",
            gridTemplateColumns: "minmax(0, 1fr)",
            gap: "var(--culmen-space-3)",
            padding: `0 ${edge} ${edge}`,
            overflow: "auto",
          }}
        >
          <Stack direction="row" align="start" gap="3" wrap>
            <Groups workspace={workspace} />
            <OrderFilters workspace={workspace} />
          </Stack>
          <Orders workspace={workspace} />
        </AppShell.Main>
        <Announcement workspace={workspace} />
      </div>
    </AppShell.Root>
  );
}

const meta = {
  title: "Blocks/Data workspace",
  parameters: {
    screenshot: { width: 1280, height: 760 },
    layout: "fullscreen",
    docs: { story: { height: "48rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const OrdersAll: Story = {
  parameters: { phoneHeight: 896 },
  render: () => <DataWorkspace />,
};

export const OrdersToShip: Story = {
  render: () => <DataWorkspace initial={{ view: "to-ship" }} />,
};

export const OrdersViewChanged: Story = {
  parameters: { phoneHeight: 896 },
  render: () => (
    <DataWorkspace
      initial={{
        view: "late",
        filters: [
          ...firstViews[2]!.filters,
          { key: "delivery", operator: "is", values: ["Express"] },
        ],
        groupBy: "packer",
      }}
    />
  ),
};

export const OrdersNothingFound: Story = {
  render: () => (
    <DataWorkspace
      initial={{ filters: [{ key: "shipBy", operator: "at-least", values: ["2027-01-01"] }] }}
    />
  ),
};

export const OrdersForAgents: Story = { render: () => <DataWorkspace offered /> };
