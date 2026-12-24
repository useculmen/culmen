import { gridActions } from "../engines/grid/actions.ts";
import type { BlockSpec } from "./index.ts";

const { readRows, sort, filter, editCells } = gridActions;

export default {
  name: "Data workspace",
  summary:
    "A list of orders to work through all day: saved views that set the filters, sorting and groups and can be changed, saved or reset, above an editable grid of two thousand rows with an agent's staged changes, with a phone layout. Agents get the same actions as people, and people review what they change.",
  components: [
    "app-shell",
    "badge",
    "button",
    "change-review",
    "data-grid",
    "filter-bar",
    "heading",
    "live-region",
    "native-select",
    "stack",
    "text",
    "toggle",
    "toggle-group",
    "visually-hidden",
  ],
  actions: {
    showView: {
      summary: "Show a saved view, with its own filters, sort order and groups",
      inputs: { view: { type: "string", required: true, holds: "The value of the view" } },
      effect: "change",
    },
    groupBy: {
      summary: "Put the rows in groups by a column",
      inputs: {
        key: {
          type: "string",
          required: true,
          holds: "The key of the column. Empty for no groups",
        },
      },
      effect: "change",
    },
    readRows,
    sort,
    filter,
    editCells,
  },
} as const satisfies BlockSpec;
