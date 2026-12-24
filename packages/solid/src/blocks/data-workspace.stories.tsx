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
import { blocks, translate } from "@culmen/core";
import { connectWebMcp } from "@culmen/core/adapters/webmcp";
import type { DataTableSort } from "@culmen/core/data-table";
import {
  createOperator,
  defineAction,
  type AppState,
  type Operator,
} from "@culmen/core/engines/bridge";
import { createMemoryRows, offerGrid, writeToRows, type GridView } from "@culmen/core/engines/grid";
import {
  createStagedChanges,
  isWaiting,
  showChangeValue,
  type StagedChange,
} from "@culmen/core/engines/operate";
import { filterText, type FilterField, type GridFilter } from "@culmen/core/filter";
import { urlFilters, urlSort, urlText, type UrlCodec } from "@culmen/core/url-state";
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
import { Badge, type BadgeVariant } from "../badge/badge.tsx";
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
import { clearHash, hashUrl } from "./hash-url.ts";

const statusVariant = {
  "To pack": "warning",
  Packed: "accent",
  Shipped: "neutral",
  Delivered: "success",
  Cancelled: "danger",
} as const satisfies Record<string, BadgeVariant>;

type Status = keyof typeof statusVariant;

const statuses = Object.keys(statusVariant) as Status[];
const deliveries = ["Standard", "Express", "Pickup"] as const;
const packers = ["Ada Okafor", "Grace Lin", "Omar Haddad", "Lena Fischer"] as const;
const firstNames = ["Mona", "Silas", "Carla", "Ken", "Priya", "Jonas", "Amara", "Tomas", "Wei"];
const lastNames = ["Castillo", "Reed", "Ruiz", "Adams", "Nair", "Lind", "Diallo", "Novak"];
const notes = ["", "", "Gift wrap", "", "", "Leave with the neighbor", "", "Call before delivery"];

interface Order {
  id: string;
  customer: string;
  status: Status;
  shipBy: string;
  delivery: (typeof deliveries)[number];
  items: number;
  total: number;
  packer: string;
  note: string;
}

const today = Date.UTC(2026, 2, 12);
const dayLength = 86_400_000;
const perDay = 25;

const dayFromToday = (days: number) =>
  new Date(today + days * dayLength).toISOString().slice(0, 10);

const pick = <V,>(values: readonly V[], at: number) => values[at % values.length]!;

const statusOf = (at: number, daysLeft: number): Status => {
  if (at % 53 === 40) return "Cancelled";
  if (daysLeft > 1) return at % 3 === 0 ? "Packed" : "To pack";
  if (daysLeft > -6 && at % 11 === 4) return "To pack";
  return daysLeft > -3 ? "Shipped" : "Delivered";
};

const orders: Order[] = Array.from({ length: 2000 }, (_, at) => {
  const daysLeft = 4 + (at % 3) - Math.floor(at / perDay);
  const status = statusOf(at, daysLeft);
  const items = 1 + ((at * 7) % 6);
  return {
    id: `SO-${6120 - at}`,
    customer: `${pick(firstNames, at * 5)} ${pick(lastNames, at * 3 + Math.floor(at / 8))}`,
    status,
    shipBy: dayFromToday(daysLeft),
    delivery: pick(deliveries, at % 7 === 0 ? 2 : at % 4 === 1 ? 1 : 0),
    items,
    total: items * (18 + ((at * 37) % 90)),
    packer: status === "To pack" && at % 2 === 0 ? "" : pick(packers, at + Math.floor(at / 9)),
    note: pick(notes, at * 3),
  };
});

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

const columns: DataGridColumnProps<Order>[] = [
  { key: "id", header: "Order", width: 6.5, pin: "start", sortable: true },
  { key: "customer", header: "Customer", minWidth: 11, sortable: true, editable: true },
  {
    key: "status",
    header: "Status",
    width: 8,
    options: statuses,
    sortable: true,
    editable: true,
    cell: (value) => <Badge variant={statusVariant[value as Status]}>{String(value)}</Badge>,
  },
  { key: "shipBy", header: "Ship by", type: "date", width: 9, sortable: true, editable: true },
  {
    key: "delivery",
    header: "Delivery",
    width: 8,
    options: deliveries,
    sortable: true,
    editable: true,
  },
  { key: "packer", header: "Packer", width: 9, options: packers, sortable: true, editable: true },
  { key: "items", header: "Items", type: "number", width: 6, sortable: true },
  {
    key: "total",
    header: "Total",
    type: "number",
    width: 7,
    sortable: true,
    format: (value) => money.format(Number(value)),
  },
  { key: "note", header: "Note", minWidth: 13, editable: true },
];

const filterFields: FilterField[] = [
  { key: "status", label: "Status", options: statuses },
  { key: "shipBy", label: "Ship by", type: "date" },
  { key: "delivery", label: "Delivery", options: deliveries },
  { key: "packer", label: "Packer", options: packers },
];

const groupings = [
  { value: "", label: "No groups" },
  { value: "status", label: "Group by status" },
  { value: "delivery", label: "Group by delivery" },
  { value: "packer", label: "Group by packer" },
];

type Arrangement = Pick<GridView, "sorts" | "groupBy"> & { filters: readonly GridFilter[] };

interface SavedView extends Arrangement {
  value: string;
  label: string;
}

const unshipped: GridFilter = { key: "status", operator: "is", values: ["To pack", "Packed"] };

const firstViews: SavedView[] = [
  {
    value: "all",
    label: "All orders",
    filters: [],
    sorts: [{ key: "id", direction: "descending" }],
    groupBy: null,
  },
  {
    value: "to-ship",
    label: "To ship",
    filters: [unshipped],
    sorts: [{ key: "shipBy", direction: "ascending" }],
    groupBy: "delivery",
  },
  {
    value: "late",
    label: "Late",
    filters: [unshipped, { key: "shipBy", operator: "at-most", values: [dayFromToday(-1)] }],
    sorts: [{ key: "shipBy", direction: "ascending" }],
    groupBy: null,
  },
];

const arrangementKey = ({ filters, sorts, groupBy }: Arrangement) =>
  JSON.stringify([
    filters
      .map((filter) => urlFilters.serialize([{ ...filter, values: filter.values.toSorted() }]))
      .toSorted(),
    sorts.map(urlSort.serialize),
    groupBy,
  ]);

const changedOnly = <T,>(codec: UrlCodec<T>, initial?: T): UrlCodec<T | undefined> => ({
  parse: (raw) => (raw === null ? initial : codec.parse(raw)),
  serialize: (value) => (value === undefined ? null : (codec.serialize(value) ?? "")),
});

interface Place {
  view: string;
  filters: GridFilter[];
  sort: DataTableSort | null;
  groupBy: string;
}

const openOrders = () => {
  const source = createMemoryRows({
    rows: orders,
    getRowId: ({ id }) => id,
    validate: ({ key, value }) =>
      key === "customer" && String(value ?? "").trim() === ""
        ? "An order needs a customer."
        : undefined,
  });
  const staged = createStagedChanges({ write: writeToRows(source) });
  const by = { kind: "agent", id: "shipping", name: "Shipping agent" } as const;
  const suggest = (at: number, key: "delivery" | "packer" | "shipBy", after: string) => {
    const order = orders[at]!;
    const label = columns.find((column) => column.key === key)!.header;
    return { target: order.id, key, label, before: order[key], after, by };
  };
  staged.stage([
    suggest(2, "packer", "Omar Haddad"),
    suggest(3, "delivery", "Express"),
    suggest(6, "shipBy", dayFromToday(2)),
  ]);
  return { source, staged };
};

const edge = "var(--culmen-space-4)";

interface Shown extends Arrangement {
  view: string;
}

const columnLabel = (key: string) => columns.find((column) => column.key === key)?.header ?? key;

const showFilter = (filter: GridFilter) => {
  const { type, options } = columns.find(({ key }) => key === filter.key)!;
  const field = { key: filter.key, label: columnLabel(filter.key), type, options };
  return filterText(filter, field as FilterField, translate, "en-US");
};

const showView = ({ view, ...arrangement }: Shown) => {
  const saved = firstViews.find(({ value }) => value === view)!;
  if (arrangementKey(arrangement) === arrangementKey(saved)) return saved.label;
  const [sort] = arrangement.sorts;
  const parts = [
    ...arrangement.filters.map(showFilter),
    ...(sort ? [`${columnLabel(sort.key)} ${sort.direction}`] : []),
    ...groupings.filter(({ value }) => value === arrangement.groupBy).map(({ label }) => label),
  ];
  return `${saved.label}, changed: ${parts.join(", ")}`;
};

const showChange = (value: unknown, { target }: StagedChange) =>
  target === "app" ? showView(value as Shown) : showChangeValue(value, translate);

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
            <div style={{ "margin-block-start": "calc(-1 * var(--culmen-space-1-5))" }}>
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
