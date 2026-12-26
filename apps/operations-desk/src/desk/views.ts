import type { FilterField, GridFilter } from "@culmen/core/filter";
import type { AppState } from "@culmen/core/engines/bridge";
import {
  recordViewText,
  urlRecordView,
  type RecordView,
  type SavedRecordView,
} from "@culmen/core/engines/records";
import { createUrlState } from "@culmen/solid/url-state";
import { columns } from "./columns.tsx";
import { dayFromToday, deliveries, packers, statuses } from "./sample.ts";

export const filterFields: FilterField[] = [
  { key: "status", label: "Status", options: statuses },
  { key: "shipBy", label: "Ship by", type: "date" },
  { key: "delivery", label: "Delivery", options: deliveries },
  { key: "packer", label: "Packer", options: packers },
];

export const searchKeys = ["id", "customer"];

export const groupings = ["status", "delivery", "packer"];

const unshipped: GridFilter = { key: "status", operator: "is", values: ["To pack", "Packed"] };
const late: GridFilter = { key: "shipBy", operator: "at-most", values: [dayFromToday(-1)] };

export const savedViews: SavedRecordView[] = [
  { id: "all", label: "All orders", sorts: [{ key: "id", direction: "descending" }] },
  {
    id: "to-ship",
    label: "To ship",
    filters: [unshipped],
    sorts: [{ key: "shipBy", direction: "ascending" }],
  },
  {
    id: "late",
    label: "Late",
    filters: [unshipped, late],
    sorts: [{ key: "shipBy", direction: "ascending" }],
  },
];

export const createView = (): AppState<RecordView> => {
  const [read, write] = createUrlState("view", urlRecordView(savedViews));
  const text = recordViewText(columns, { views: savedViews });
  return { key: "view", label: "View", text, read, write };
};
