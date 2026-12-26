import { createMemoryRows, type GridColumn, type RowSource } from "@culmen/core/engines/grid";
import type { RecordAction, RecordFailure, SavedRecordView } from "@culmen/core/engines/records";
import type { FilterField } from "@culmen/core/filter";

export interface Order {
  id: string;
  customer: string;
  status: string;
  shipBy: string;
  total: number;
}

const statuses = ["To pack", "Packed", "Shipped", "Delivered"] as const;
const customers = ["Mona Castillo", "Silas Reed", "Carla Ruiz", "Ken Adams", "Priya Nair"] as const;

export const orders: readonly Order[] = Array.from({ length: 48 }, (_, at) => ({
  id: `SO-${4120 - at}`,
  customer: customers[(at * 3) % customers.length]!,
  status: statuses[Math.min(3, Math.floor(at / 14) + (at % 2))]!,
  shipBy: new Date(Date.UTC(2026, 8, 24 - Math.floor(at / 3))).toISOString().slice(0, 10),
  total: 20 + ((at * 37) % 160),
}));

export const orderId = ({ id }: Order): string => id;

export const orderColumns = [
  {
    key: "id",
    header: "Order",
    essential: true,
    nowrap: true,
    sortable: true,
    hideable: false,
    width: 7,
  },
  { key: "customer", header: "Customer", sortable: true, minWidth: 10 },
  {
    key: "status",
    header: "Status",
    essential: true,
    nowrap: true,
    sortable: true,
    options: statuses,
    width: 8,
  },
  { key: "shipBy", header: "Ship by", type: "date", nowrap: true, sortable: true, width: 8 },
  { key: "total", header: "Total", type: "number", align: "end", sortable: true, width: 7 },
] as const satisfies readonly (GridColumn<Order> & { essential?: boolean })[];

export const orderFields: readonly FilterField[] = [
  { key: "status", label: "Status", options: statuses },
  { key: "shipBy", label: "Ship by", type: "date" },
];

export const orderViews: readonly SavedRecordView[] = [
  { id: "all", label: "All" },
  {
    id: "to-ship",
    label: "To ship",
    filters: [{ key: "status", operator: "is", values: ["To pack", "Packed"] }],
    sorts: [{ key: "shipBy", direction: "ascending" }],
  },
  {
    id: "large",
    label: "Large",
    filters: [{ key: "total", operator: "at-least", values: ["120"] }],
    sorts: [{ key: "total", direction: "descending" }],
  },
];

export const orderSearchKeys = ["id", "customer"] as const;

export const orderGroupings = ["status", "customer"] as const;

const wait = (time: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, time);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });

export const orderSource = (delay = 0): RowSource<Order> => {
  const rows = createMemoryRows({ rows: orders, getRowId: orderId });
  return {
    ...rows,
    query: async (query, signal) => {
      await wait(delay, signal);
      return rows.query(query, signal);
    },
  };
};

const failuresIn = (ids: readonly string[]): RecordFailure[] =>
  ids.flatMap((id) => {
    const order = orders.find((entry) => entry.id === id);
    return order?.status === "Packed" ? [{ id, message: "A courier is on the way." }] : [];
  });

export const cancelOrders = (delay = 0): RecordAction => ({
  id: "cancel",
  label: "Cancel orders",
  danger: true,
  batch: 2,
  run: async (ids, { signal }) => {
    await wait(delay, signal);
    return failuresIn(ids);
  },
});

export const holdOrders = (delay = 0): RecordAction => ({
  id: "hold",
  label: "Hold",
  run: (_ids, { signal }) => wait(delay, signal),
});
