import type { ActionSpec, DataSpec } from "../../contract.ts";
import { filterOperators, type FilterOperator } from "../../filter.ts";

const rowId = {
  type: "string",
  required: true,
  holds: "The id of the row",
} as const satisfies DataSpec;

const columnKey = {
  type: "string",
  required: true,
  holds: "The key of the column",
} as const satisfies DataSpec;

export const gridActions = {
  readRows: {
    summary: "Read rows in the order the grid shows them, with their ids and cell values",
    inputs: {
      offset: { type: "number", holds: "How many rows to skip. Starts at 0" },
      limit: { type: "number", required: true, holds: "The most rows to return" },
    },
    effect: "read",
  },
  goToCell: {
    summary: "Scroll to a cell and make it the active one",
    inputs: { rowId, key: columnKey },
    effect: "read",
  },
  sort: {
    summary: "Replace the sort order. An empty list removes it",
    inputs: {
      sorts: {
        type: "list",
        required: true,
        of: {
          key: columnKey,
          direction: {
            type: "option",
            options: ["ascending", "descending"],
            required: true,
            holds: "The direction to sort in",
          },
        },
        holds: "The columns to sort by, the most important first",
      },
    },
    effect: "change",
  },
  filter: {
    summary: "Replace the filters. A row must match all of them, and an empty list removes them",
    inputs: {
      filters: {
        type: "list",
        required: true,
        of: {
          key: columnKey,
          operator: {
            type: "option",
            options: Object.keys(filterOperators) as FilterOperator[],
            required: true,
            holds: "How the cell is compared with the values",
          },
          values: {
            type: "list",
            of: "string",
            required: true,
            holds: "The values to compare with, as text",
          },
        },
        holds: "The filters",
      },
    },
    effect: "change",
  },
  editCells: {
    summary: "Change the values of cells",
    inputs: {
      cells: {
        type: "list",
        required: true,
        of: {
          rowId,
          key: columnKey,
          value: {
            type: "string",
            required: true,
            holds: "The new value, written as a person would type it. Empty text clears the cell",
          },
        },
        holds: "The cells to change",
      },
    },
    effect: "change",
  },
} as const satisfies Record<string, ActionSpec>;
