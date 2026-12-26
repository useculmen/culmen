import "@culmen/css/action-group.css";
import "@culmen/css/app-shell.css";
import "@culmen/css/badge.css";
import "@culmen/css/change-review.css";
import "@culmen/css/data-grid.css";
import "@culmen/css/filter-bar.css";
import "@culmen/css/live-region.css";
import "@culmen/css/native-select.css";
import "@culmen/css/page-header.css";
import "@culmen/css/segmented-control.css";
import "@culmen/css/stack.css";
import "@culmen/css/visually-hidden.css";
import { blocks } from "@culmen/core";
import { connectWebMcp } from "@culmen/core/adapters/webmcp";
import {
  createOperator,
  defineAction,
  type AppState,
  type Operator,
} from "@culmen/core/engines/bridge";
import { offerGrid } from "@culmen/core/engines/grid";
import { urlFilters, urlSort, urlText } from "@culmen/core/url-state";
import {
  createEffect,
  createMemo,
  createSignal,
  onCleanup,
  onSettled,
  Show,
  untrack,
} from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { ActionGroup } from "../action-group/action-group.tsx";
import { AppShell } from "../app-shell/app-shell.tsx";
import { Badge } from "../badge/badge.tsx";
import { ChangeReview } from "../change-review/change-review.tsx";
import { DataGrid, type DataGridColumnProps } from "../data-grid/data-grid.tsx";
import { FilterBar } from "../filter-bar/filter-bar.tsx";
import { LiveRegion } from "../live-region/live-region.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { PageHeader } from "../page-header/page-header.tsx";
import { SegmentedControl } from "../segmented-control/segmented-control.tsx";
import { Stack } from "../stack/stack.tsx";
import { createUrlState } from "../url-state/url-state.ts";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";
import {
  arrangementKey,
  changedOnly,
  columns as orderColumns,
  filterFields,
  firstViews,
  groupings,
  openOrders,
  statusVariant,
  type Arrangement,
  type Order,
  type Place,
  type SavedView,
  type Shown,
  type Status,
  viewText,
} from "@culmen/conformance/samples/data-workspace";
import { clearHash, hashUrl } from "@culmen/conformance/samples/hash-url";

const columns = orderColumns.map((column): DataGridColumnProps<Order> =>
  column.key === "status"
    ? {
        ...column,
        cell: (value) => <Badge variant={statusVariant[value as Status]}>{String(value)}</Badge>,
      }
    : column,
);

const newOrder = { value: "new", label: "New order", icon: "add", primary: true } as const;

const firstActions = [newOrder];

const changedActions = [
  { value: "save", label: "Save view" },
  { value: "reset", label: "Reset view" },
  newOrder,
];

const edge = "var(--culmen-space-4)";

function DataWorkspace(props: { initial?: Partial<Place>; operator?: Operator | undefined }) {
  const url = { source: hashUrl };
  const initial = untrack(() => props.initial ?? {});
  const { source, staged } = openOrders();
  const [views, setViews] = createSignal<readonly SavedView[]>(firstViews);
  const [viewParam, setView] = createUrlState("view", urlText(initial.view ?? "all"), url);
  const [filters, setFilters] = createUrlState(
    "filter",
    changedOnly(urlFilters, initial.filters),
    url,
  );
  const [sort, setSort] = createUrlState("sort", changedOnly(urlSort, initial.sort), url);
  const [group, setGroup] = createUrlState("group", changedOnly(urlText(), initial.groupBy), url);
  const [said, setSaid] = createSignal("");
  let switcher!: HTMLDivElement;

  onCleanup(clearHash);

  const view = createMemo(() => views().find(({ value }) => value === viewParam()) ?? views()[0]!);
  const shown = createMemo((): Arrangement => {
    const sorted = sort();
    const grouped = group();
    return {
      filters: filters() ?? view().filters,
      sorts: sorted === undefined ? view().sorts : sorted ? [sorted] : [],
      groupBy: grouped === undefined ? view().groupBy : grouped || null,
    };
  });
  const changed = createMemo(() => arrangementKey(shown()) !== arrangementKey(view()));
  const found = createMemo(() =>
    source.query({ ...shown(), offset: 0, limit: 0 }, new AbortController().signal),
  );

  const showSaved = () => {
    setFilters(undefined);
    setSort(undefined);
    setGroup(undefined);
  };
  const finish = (text: string) => {
    showSaved();
    setSaid(text);
    switcher.querySelector<HTMLElement>("input:checked")?.focus();
  };
  const openView = (value: string) => {
    setView(value);
    showSaved();
    setSaid("");
  };
  const savedView = (value: string): Shown => {
    const {
      filters: ruled,
      sorts,
      groupBy: key,
    } = untrack(views).find((entry) => entry.value === value)!;
    return { view: value, filters: ruled, sorts, groupBy: key };
  };
  const offerActions = ({ offer }: Operator) => {
    const { showView: showSpec, groupBy } = blocks["data-workspace"].actions;
    const arrangement: AppState<Shown> = {
      key: "view",
      label: "View",
      text: viewText,
      read: () => ({ view: view().value, ...shown() }),
      write: ({ view: next, ...arranged }) => {
        const saved = views().find(({ value }) => value === next)!;
        openView(next);
        if (arrangementKey(arranged) === arrangementKey(saved)) return;
        setFilters([...arranged.filters]);
        setSort(arranged.sorts[0] ?? null);
        setGroup(arranged.groupBy ?? "");
      },
    };
    return offer({
      showView: defineAction(
        {
          ...showSpec,
          inputs: {
            view: { ...showSpec.inputs.view, type: "option", options: ["all", "to-ship", "late"] },
          },
        },
        (inputs, { change }) => change(arrangement, savedView(inputs.view)),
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
          change(arrangement, { ...arrangement.read(), groupBy: key || null }),
      ),
      ...offerGrid({ source, columns, staged, view: arrangement }),
    });
  };
  createEffect(
    () => props.operator,
    (operator) => operator && offerActions(operator),
  );
  const save = () => {
    const { value, label } = view();
    const arrangement = shown();
    setViews((all) =>
      all.map((entry) => (entry.value === value ? { ...entry, ...arrangement } : entry)),
    );
    finish(`${label} is saved`);
  };
  const reset = () => finish(`${view().label} is back to how it was saved`);

  return (
    <AppShell.Root>
      <div
        style={{
          "block-size": "100dvh",
          "box-sizing": "border-box",
          display: "grid",
          "grid-template-rows": "auto minmax(0, 1fr)",
          "grid-template-columns": "minmax(0, 1fr)",
        }}
      >
        <Stack gap="3" style={{ padding: `${edge} ${edge} var(--culmen-space-3)` }}>
          <PageHeader
            title="Orders"
            description={changed() && "You changed this view."}
            focus={false}
            actions={
              <ActionGroup
                actions={changed() ? changedActions : firstActions}
                onAction={(value) => {
                  if (value === "save") save();
                  if (value === "reset") reset();
                }}
              />
            }
          >
            <div ref={switcher}>
              <SegmentedControl
                label="Saved views"
                labelHidden
                size="sm"
                items={views()}
                value={view().value}
                onValueChange={openView}
              />
            </div>
            <div style={{ flex: "1 1 6rem", "min-inline-size": 0, "max-inline-size": "11rem" }}>
              <NativeSelect
                label={<VisuallyHidden>Groups</VisuallyHidden>}
                size="sm"
                value={shown().groupBy ?? ""}
                items={groupings}
                onValueChange={(key) => {
                  setGroup(key);
                  setSaid("");
                }}
              />
            </div>
          </PageHeader>
          <Show when={props.operator}>
            {(operator) => <ChangeReview staged={operator().changes} />}
          </Show>
        </Stack>
        <AppShell.Main
          style={{
            display: "grid",
            "grid-template-rows": "auto minmax(18rem, 1fr)",
            "grid-template-columns": "minmax(0, 1fr)",
            gap: "var(--culmen-space-3)",
            padding: `0 ${edge} ${edge}`,
            overflow: "auto",
          }}
        >
          <FilterBar
            aria-label="Order filters"
            fields={filterFields}
            filters={shown().filters}
            resultCount={found().total}
            onFiltersChange={(next) => {
              setFilters(next);
              setSaid("");
            }}
          />
          <DataGrid
            aria-label={`Orders, ${view().label}`}
            source={source}
            columns={columns}
            staged={staged}
            filters={shown().filters}
            sort={shown().sorts[0] ?? null}
            groupBy={shown().groupBy}
            empty="No order matches these filters."
            onSortChange={(next) => {
              setSort(next);
              setSaid("");
            }}
          />
        </AppShell.Main>
        <LiveRegion>{changed() ? `You changed the view ${view().label}` : said()}</LiveRegion>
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

function WorkspaceForAgents() {
  const [operator, setOperator] = createSignal<Operator>();
  onSettled(() => {
    const made = createOperator();
    setOperator(() => made);
    connectWebMcp(made);
    return made.destroy;
  });
  return <DataWorkspace operator={operator()} />;
}

export const OrdersForAgents: Story = {
  render: () => <WorkspaceForAgents />,
};
