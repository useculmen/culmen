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
import { blocks } from "@culmen/core";
import { connectWebMcp } from "@culmen/core/adapters/webmcp";
import {
  createOperator,
  defineAction,
  type AppState,
  type Operator,
} from "@culmen/core/engines/bridge";
import { offerGrid } from "@culmen/core/engines/grid";
import { isWaiting } from "@culmen/core/engines/operate";
import { urlFilters, urlSort, urlText } from "@culmen/core/url-state";
import {
  createEffect,
  createMemo,
  createSignal,
  For,
  onCleanup,
  onSettled,
  Show,
  untrack,
} from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { AppShell } from "../app-shell/app-shell.tsx";
import { Badge } from "../badge/badge.tsx";
import { Button } from "../button/button.tsx";
import { ChangeReview } from "../change-review/change-review.tsx";
import { DataGrid, type DataGridColumnProps } from "../data-grid/data-grid.tsx";
import { FilterBar } from "../filter-bar/filter-bar.tsx";
import { Heading } from "../heading/heading.tsx";
import { LiveRegion } from "../live-region/live-region.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { Stack } from "../stack/stack.tsx";
import { Text } from "../text/text.tsx";
import { ToggleGroup } from "../toggle-group/toggle-group.tsx";
import { Toggle } from "../toggle/toggle.tsx";
import { createStoreSignal } from "../store-signal/store-signal.ts";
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
  showChange,
  statusVariant,
  type Arrangement,
  type Order,
  type Place,
  type SavedView,
  type Shown,
  type Status,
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

const edge = "var(--culmen-space-4)";

function AgentChanges(props: { operator: Operator }) {
  const { changes } = untrack(() => props.operator);
  const open = createStoreSignal(changes.subscribe, () => changes.changes().filter(isWaiting));
  return (
    <Show when={open().length > 0}>
      <ChangeReview
        changes={open()}
        format={showChange}
        onKeep={(ids) => void changes.keep(ids)}
        onUndo={(ids) => void changes.undo(ids)}
      />
    </Show>
  );
}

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
    switcher.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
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
        <Stack as="header" gap="3" style={{ padding: `${edge} ${edge} var(--culmen-space-3)` }}>
          <Stack direction="row" align="center" justify="between" gap="3" wrap>
            <Heading level={1} size="xl">
              Orders
            </Heading>
            <Button startIcon="add">New order</Button>
          </Stack>
          <Stack direction="row" align="center" gap="3" wrap>
            <div ref={switcher}>
              <ToggleGroup
                aria-label="Saved views"
                value={[view().value]}
                deselectable={false}
                onValueChange={([value]: string[]) => {
                  if (value === undefined) return;
                  openView(value);
                }}
              >
                <For each={views()} keyed={({ value }) => value}>
                  {(entry) => (
                    <Toggle variant="outline" value={entry().value}>
                      {entry().label}
                    </Toggle>
                  )}
                </For>
              </ToggleGroup>
            </div>
            <Show when={changed()}>
              <Stack direction="row" align="center" gap="2" wrap>
                <Text tone="muted">View changed</Text>
                <Button variant="outline" size="sm" onClick={save}>
                  Save view
                </Button>
                <Button variant="ghost" size="sm" onClick={reset}>
                  Reset view
                </Button>
              </Stack>
            </Show>
          </Stack>
          <Show when={props.operator}>{(operator) => <AgentChanges operator={operator()} />}</Show>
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
          <Stack direction="row" align="start" gap="3" wrap>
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
            <FilterBar
              aria-label="Order filters"
              fields={filterFields}
              filters={shown().filters}
              resultCount={found().total}
              style={{ flex: "1 1 16rem", "min-inline-size": 0 }}
              onFiltersChange={(next) => {
                setFilters(next);
                setSaid("");
              }}
            />
          </Stack>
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
