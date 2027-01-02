import { createColumnarTable } from "@culmen/core/engines/columnar";
import { serveRows } from "@culmen/core/engines/grid";
import { servePivot } from "@culmen/core/engines/pivot";
import { customerCount, orderCount, regions, type Order } from "./ten-million.ts";

const day = 86_400_000;

const firstDay = Date.UTC(2024, 0, 1);

const customers = Array.from({ length: customerCount }, (_, at) => `Customer ${at + 1}`);

const fill = (valueAt: (row: number) => number) => {
  const values = new Float64Array(orderCount);
  for (let row = 0; row < orderCount; row += 1) values[row] = valueAt(row);
  return values;
};

const pick = (entries: readonly string[], factor: number) => {
  const codes = new Uint32Array(orderCount);
  for (let row = 0; row < orderCount; row += 1) codes[row] = (row * factor) % entries.length;
  return { entries, codes };
};

const table = createColumnarTable<Order>({
  columns: { id: "number", customer: "text", region: "text", total: "number", placed: "date" },
  rowId: "id",
});

serveRows(table.rows, self);
servePivot(table.pivot, self);

table.addColumns({
  id: fill((row) => row + 1),
  customer: pick(customers, 7919),
  region: pick(regions, 3),
  total: fill((row) => ((row * 7919) % orderCount) / 100),
  placed: fill((row) => firstDay + ((row * 31) % 730) * day),
});
