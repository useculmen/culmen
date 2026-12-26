import { expect, test } from "vitest";
import {
  createDataTable,
  sortChoices,
  sortOfValue,
  type DataTableSort,
  type DataTableSource,
} from "./data-table.ts";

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

const bothWays = (key: string) => [
  { key, direction: "ascending" },
  { key, direction: "descending" },
];

test("offers both directions of each sortable shown column, and of the sorted one", () => {
  const columns = [
    { key: "first name", header: "Name", sortable: true },
    { key: "role", header: "Role" },
    { key: "age", header: "Age", sortable: true },
  ];
  const shown = columns.slice(0, 2);
  const offered = (sort: DataTableSort | null) => {
    const { value, choices } = sortChoices(columns, shown, sort);
    return [sortOfValue(value), choices.map((choice) => sortOfValue(choice.value))];
  };
  expect(offered(null)).toEqual([null, bothWays("first name")]);
  const [byAge] = bothWays("age") as DataTableSort[];
  expect(offered(byAge!)).toEqual([byAge, [...bothWays("first name"), ...bothWays("age")]]);
  expect(offered({ key: "gone", direction: "ascending" })).toEqual([null, bothWays("first name")]);
});
