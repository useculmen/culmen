import { Badge, type BadgeVariant } from "@culmen/solid/badge";
import type { DataGridColumnProps } from "@culmen/solid/data-grid";
import { showMoney } from "./format.ts";
import { OrderLink } from "./order-link.tsx";
import { deliveries, packers, statuses, type Order, type Status } from "./sample.ts";

const statusVariant: Record<Status, BadgeVariant> = {
  "To pack": "warning",
  Packed: "accent",
  Shipped: "neutral",
  Delivered: "success",
  Cancelled: "danger",
};

export function StatusBadge(props: { status: Status }) {
  return <Badge variant={statusVariant[props.status]}>{props.status}</Badge>;
}

export const columns: DataGridColumnProps<Order>[] = [
  {
    key: "id",
    header: "Order",
    width: 6.5,
    pin: "start",
    sortable: true,
    cell: (value) => <OrderLink id={String(value)} tabindex="-1" />,
  },
  { key: "customer", header: "Customer", minWidth: 10, sortable: true },
  {
    key: "status",
    header: "Status",
    width: 8,
    options: statuses,
    sortable: true,
    editable: true,
    cell: (value) => <StatusBadge status={value as Status} />,
  },
  { key: "packer", header: "Packer", width: 9, options: packers, sortable: true, editable: true },
  { key: "shipBy", header: "Ship by", type: "date", width: 9, sortable: true, editable: true },
  {
    key: "delivery",
    header: "Delivery",
    width: 8,
    options: deliveries,
    sortable: true,
    editable: true,
  },
  {
    key: "total",
    header: "Total",
    type: "number",
    width: 7,
    sortable: true,
    format: (value) => showMoney(Number(value)),
  },
  { key: "note", header: "Note", minWidth: 13, editable: true },
];
