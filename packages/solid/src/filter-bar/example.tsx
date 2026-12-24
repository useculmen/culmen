import "@culmen/css/filter-bar.css";
import { matchesFilters, type FilterField, type GridFilter } from "@culmen/core/filter";
import { createSignal } from "solid-js";
import { FilterBar } from "./filter-bar.tsx";

const fields: FilterField[] = [
  { key: "status", label: "Status", options: ["Todo", "Done"] },
  { key: "points", label: "Points", type: "number" },
];

const issues: Record<string, unknown>[] = [
  { status: "Todo", points: 3 },
  { status: "Done", points: 5 },
];

export function Example() {
  const [filters, setFilters] = createSignal<readonly GridFilter[]>([
    { key: "status", operator: "is", values: ["Todo"] },
  ]);
  const shown = () => issues.filter((issue) => matchesFilters((key) => issue[key], filters()));
  return (
    <FilterBar
      fields={fields}
      filters={filters()}
      onFiltersChange={setFilters}
      resultCount={shown().length}
    />
  );
}
