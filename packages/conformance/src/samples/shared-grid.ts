import { yjsPeople, yjsRecords } from "@culmen/core/adapters/yjs";
import { createSharedRows, type GridColumn, type GridPlace } from "@culmen/core/engines/grid";
import { editors, openPlaces } from "./together.ts";

export interface StockItem {
  id: string;
  name: string;
  shelf: string;
  count: number;
  order: string;
}

export const stockColumns: readonly GridColumn<StockItem>[] = [
  { key: "name", header: "Item", editable: true, width: 14 },
  { key: "shelf", header: "Shelf", editable: true, width: 8 },
  { key: "count", header: "Count", type: "number", editable: true, width: 8 },
];

const stock: readonly StockItem[] = [
  { id: "cups", name: "Paper cups", shelf: "A1", count: 240, order: "a0" },
  { id: "lids", name: "Lids", shelf: "A1", count: 180, order: "a1" },
  { id: "beans", name: "Coffee beans", shelf: "B2", count: 36, order: "a2" },
  { id: "milk", name: "Oat milk", shelf: "C1", count: 48, order: "a3" },
];

export const openGrid = () => {
  const { places, ...line } = openPlaces(editors.length);
  const [you, tom, planner] = places.map(({ doc, awareness }, index) => {
    const items = yjsRecords<StockItem>(doc.getMap("stock"), { orderBy: "order" });
    return {
      items,
      source: createSharedRows(items),
      people: yjsPeople<GridPlace>(awareness, editors[index]!, { tellEvery: 0 }),
      write: (id: string, after: Partial<StockItem>) => {
        const now = items.records().find((item) => item.id === id)!;
        const before = Object.fromEntries(
          (Object.keys(after) as (keyof StockItem)[]).map((key) => [key, now[key]]),
        );
        items.change([{ type: "changed", id, before, after }]);
      },
    };
  });
  you!.items.change(stock.map((after) => ({ type: "added", id: after.id, after })));
  return { ...line, you: you!, tom: tom!, planner: planner! };
};

export const openSharedGrid = () => {
  const opened = openGrid();
  opened.tom.people.moveTo({ row: "lids", column: "count" });
  opened.planner.people.moveTo({ row: "beans", column: "name" });
  return opened;
};
