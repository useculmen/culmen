import "@culmen/css/query-builder.css";
import type { FilterField } from "@culmen/core/filter";
import { QueryBuilder } from "./query-builder.tsx";

const fields: FilterField[] = [
  { key: "status", label: "Status", options: ["Draft", "Sent", "Paid"] },
  { key: "total", label: "Total", type: "number" },
];

export function Example() {
  return (
    <QueryBuilder
      fields={fields}
      defaultValue={{
        match: "all",
        rules: [
          { key: "status", operator: "is", values: ["Sent"] },
          { key: "total", operator: "between", values: ["500", "2000"] },
        ],
      }}
    />
  );
}
