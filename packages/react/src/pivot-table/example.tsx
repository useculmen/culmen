"use client";

import "@culmen/css/pivot-table.css";
import { createMemoryPivot, type PivotField } from "@culmen/core/engines/pivot";
import { PivotTable } from "./index.ts";

const source = createMemoryPivot({
  rows: [
    { region: "North", product: "Desk", year: 2025, revenue: 900 },
    { region: "North", product: "Lamp", year: 2026, revenue: 240 },
    { region: "South", product: "Desk", year: 2026, revenue: 710 },
  ],
});

const fields: PivotField[] = [
  { key: "region", label: "Region" },
  { key: "product", label: "Product" },
  { key: "year", label: "Year", type: "number", format: String },
  { key: "revenue", label: "Revenue", type: "number" },
];

export function Example() {
  return (
    <PivotTable
      aria-label="Sales"
      source={source}
      fields={fields}
      defaultLayout={{
        rows: ["region", "product"],
        columns: ["year"],
        measures: [{ key: "revenue", summary: "sum" }],
      }}
    />
  );
}
