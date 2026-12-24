import { translate } from "@culmen/core";
import type { DataTableSort } from "@culmen/core/data-table";
import {
  createMemoryRows,
  writeToRows,
  type GridColumn,
  type GridView,
} from "@culmen/core/engines/grid";
import {
  createStagedChanges,
  showChangeValue,
  type StagedChange,
} from "@culmen/core/engines/operate";
import { filterText, type FilterField, type GridFilter } from "@culmen/core/filter";
import { urlFilters, urlSort, type UrlCodec } from "@culmen/core/url-state";

export const statusVariant = {
  "To pack": "warning",
  Packed: "accent",
  Shipped: "neutral",
  Delivered: "success",
  Cancelled: "danger",
} as const;

export type Status = keyof typeof statusVariant;

const statuses = Object.keys(statusVariant) as Status[];
const deliveries = ["Standard", "Express", "Pickup"] as const;
const packers = ["Ada Okafor", "Grace Lin", "Omar Haddad", "Lena Fischer"] as const;
const firstNames = ["Mona", "Silas", "Carla", "Ken", "Priya", "Jonas", "Amara", "Tomas", "Wei"];
const lastNames = ["Castillo", "Reed", "Ruiz", "Adams", "Nair", "Lind", "Diallo", "Novak"];
const notes = ["", "", "Gift wrap", "", "", "Leave with the neighbor", "", "Call before delivery"];

export interface Order {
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

const pick = <V>(values: readonly V[], at: number) => values[at % values.length]!;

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

export const columns: GridColumn<Order>[] = [
  { key: "id", header: "Order", width: 6.5, pin: "start", sortable: true },
  { key: "customer", header: "Customer", minWidth: 11, sortable: true, editable: true },
  {
    key: "status",
    header: "Status",
    width: 8,
    options: statuses,
    sortable: true,
    editable: true,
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

export const filterFields: FilterField[] = [
  { key: "status", label: "Status", options: statuses },
  { key: "shipBy", label: "Ship by", type: "date" },
  { key: "delivery", label: "Delivery", options: deliveries },
  { key: "packer", label: "Packer", options: packers },
];

export const groupings = [
  { value: "", label: "No groups" },
  { value: "status", label: "Group by status" },
  { value: "delivery", label: "Group by delivery" },
  { value: "packer", label: "Group by packer" },
];

export type Arrangement = Pick<GridView, "sorts" | "groupBy"> & { filters: readonly GridFilter[] };

export interface SavedView extends Arrangement {
  value: string;
  label: string;
}

const unshipped: GridFilter = { key: "status", operator: "is", values: ["To pack", "Packed"] };

export const firstViews: SavedView[] = [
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

export const arrangementKey = ({ filters, sorts, groupBy }: Arrangement) =>
  JSON.stringify([
    filters
      .map((filter) => urlFilters.serialize([{ ...filter, values: filter.values.toSorted() }]))
      .toSorted(),
    sorts.map(urlSort.serialize),
    groupBy,
  ]);

export const changedOnly = <T>(codec: UrlCodec<T>, initial?: T): UrlCodec<T | undefined> => ({
  parse: (raw) => (raw === null ? initial : codec.parse(raw)),
  serialize: (value) => (value === undefined ? null : (codec.serialize(value) ?? "")),
});

export interface Place {
  view: string;
  filters: GridFilter[];
  sort: DataTableSort | null;
  groupBy: string;
}

export const openOrders = () => {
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

export interface Shown extends Arrangement {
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

export const showChange = (value: unknown, { target }: StagedChange) =>
  target === "app" ? showView(value as Shown) : showChangeValue(value, translate);
