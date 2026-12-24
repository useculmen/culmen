import { expect, test } from "vitest";
import { createDataTable, type DataTableSource } from "./data-table.ts";

interface Part {
  name: string;
  parts?: Part[];
}

test("nests the rows it has once getSubRows is given, and flattens them once it is gone", () => {
  const { table, update } = createDataTable<Part>({});
  const flat: DataTableSource<Part> = {
    data: [{ name: "Shop", parts: [{ name: "Cart" }] }],
    columns: [{ key: "name", header: "Name" }],
    getRowId: (part) => part.name,
    hasRowIds: true,
  };
  const ids = () => table.getCoreRowModel().flatRows.map(({ id }) => id);
  update(flat);
  expect(ids()).toEqual(["Shop"]);
  update({ ...flat, getSubRows: (part) => part.parts });
  expect(ids()).toEqual(["Shop", "Cart"]);
  update({ ...flat });
  expect(ids()).toEqual(["Shop"]);
});
