import { createMemoryRows, serveRows } from "@culmen/core/engines/grid";

serveRows(
  createMemoryRows({
    rows: Array.from({ length: 100_000 }, (_, row) => ({
      id: String(row),
      name: `Value ${(row * 7919) % 100_000}`,
    })),
    getRowId: ({ id }) => id,
  }),
  self,
);
