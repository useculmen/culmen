"use client";

import "@culmen/css/treemap.css";
import { Treemap } from "./index.ts";

const costs = [
  { item: "Salaries", team: "Product", cost: 412000 },
  { item: "Hosting", team: "Product", cost: 138000 },
  { item: "Advertising", team: "Marketing", cost: 164000 },
  { item: "Events", team: "Marketing", cost: 72000 },
];

export function Example() {
  return (
    <Treemap
      aria-label="Costs this year"
      data={costs}
      x="item"
      xLabel="Item"
      value="cost"
      valueLabel="Cost"
      group="team"
      groupLabel="Team"
    />
  );
}
