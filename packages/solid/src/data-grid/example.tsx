import "@culmen/css/badge.css";
import "@culmen/css/data-grid.css";
import { createMemoryRows } from "@culmen/core/engines/grid";
import { Badge } from "../badge/badge.tsx";
import { DataGrid } from "./data-grid.tsx";

interface Invoice {
  id: string;
  customer: string;
  total: number;
  status: string;
}

const invoices: Invoice[] = [
  { id: "INV-1001", customer: "Northwind", total: 120, status: "Paid" },
  { id: "INV-1002", customer: "Contoso", total: 890, status: "Sent" },
  { id: "INV-1003", customer: "Fabrikam", total: 430, status: "Late" },
];

const source = createMemoryRows({
  rows: invoices,
  getRowId: (invoice) => invoice.id,
  validate: ({ key, value }) =>
    key === "total" && Number(value) < 0 ? "A total cannot be negative." : undefined,
});

export function Example() {
  return (
    <DataGrid
      aria-label="Invoices"
      source={source}
      columns={[
        { key: "id", header: "Invoice", sortable: true },
        { key: "customer", header: "Customer", sortable: true, editable: true },
        { key: "total", header: "Total", type: "number", sortable: true, editable: true },
        {
          key: "status",
          header: "Status",
          options: ["Sent", "Paid", "Late"],
          editable: true,
          cell: (value) => <Badge>{String(value)}</Badge>,
        },
      ]}
    />
  );
}
