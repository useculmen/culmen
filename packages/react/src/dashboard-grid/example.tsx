"use client";

import "@culmen/css/dashboard-grid.css";
import "@culmen/css/stat.css";
import { Stat } from "../stat/index.ts";
import { DashboardGrid } from "./dashboard-grid.tsx";

const tiles = [
  { id: "revenue", label: "Revenue", x: 0, y: 0, width: 6, height: 2, value: "$48,200" },
  { id: "orders", label: "Orders", x: 6, y: 0, width: 6, height: 2, value: "562" },
];

export function Example() {
  return (
    <DashboardGrid aria-label="Shop" defaultTiles={tiles}>
      {(tile) => (
        <Stat.Root>
          <Stat.Value>{tile.value}</Stat.Value>
        </Stat.Root>
      )}
    </DashboardGrid>
  );
}
