import "@culmen/css/query-builder.css";
import type { FilterField, FilterGroup } from "@culmen/core/filter";
import { createSignal } from "solid-js";
import { QueryBuilder } from "./query-builder.tsx";

const fields: FilterField[] = [
  { key: "status", label: "Status", options: ["Draft", "Sent", "Paid"] },
  { key: "total", label: "Total", type: "number" },
];

export function Example() {
  const [filter, setFilter] = createSignal<FilterGroup>({
    match: "all",
    rules: [
      { key: "status", operator: "is", values: ["Sent"] },
      { key: "total", operator: "between", values: ["500", "2000"] },
    ],
  });
  return <QueryBuilder fields={fields} value={filter()} onValueChange={setFilter} />;
}
