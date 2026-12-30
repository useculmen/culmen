import type { GridColumn } from "@culmen/core/engines/grid";
import type { PivotField, PivotLayout } from "@culmen/core/engines/pivot";
import type { FilterField } from "@culmen/core/filter";

export interface Order {
  id: number;
  customer: string;
  region: string;
  total: number;
  placed: Date;
}

export const orderCount = 10_000_000;

export const customerCount = 100_000;

export const regions = ["North", "South", "East", "West", "Central"];

const money = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2 });

export const orderColumns: readonly GridColumn<Order>[] = [
  { key: "id", header: "Order", type: "number", width: 8, sortable: true },
  { key: "customer", header: "Customer", minWidth: 10, sortable: true },
  { key: "region", header: "Region", width: 7, sortable: true },
  {
    key: "total",
    header: "Total",
    type: "number",
    width: 8,
    sortable: true,
    editable: true,
    format: (value) => money.format(Number(value)),
  },
  { key: "placed", header: "Placed", type: "date", width: 9, sortable: true },
];

export const orderFilters: FilterField[] = [
  { key: "customer", label: "Customer" },
  { key: "region", label: "Region", options: regions },
  { key: "total", label: "Total", type: "number" },
  { key: "placed", label: "Placed", type: "date" },
];

export const orderFields: PivotField[] = [
  { key: "region", label: "Region" },
  { key: "customer", label: "Customer" },
  { key: "placed", label: "Placed", type: "date" },
  { key: "total", label: "Total", type: "number" },
];

export const orderLayout: PivotLayout = {
  rows: ["region"],
  columns: [],
  measures: [
    { key: "total", summary: "sum" },
    { key: "total", summary: "average" },
    { key: "customer", summary: "count" },
  ],
};
