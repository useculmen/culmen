import type { ActionSpec } from "../../contract.ts";
import { pivotSummaries } from "./summary.ts";

const fieldKey = { type: "string", required: true, holds: "The key of the field" } as const;

export const pivotActions = {
  arrange: {
    summary: "Replace the fields in the rows and columns and the values that are summarized",
    inputs: {
      rows: {
        type: "list",
        of: "string",
        required: true,
        holds: "The keys of the fields to group rows by, the outer one first",
      },
      columns: {
        type: "list",
        of: "string",
        required: true,
        holds: "The keys of the fields to group columns by. No field may be in both lists",
      },
      measures: {
        type: "list",
        required: true,
        of: {
          key: fieldKey,
          summary: {
            type: "option",
            options: pivotSummaries,
            required: true,
            holds: "How its values are summarized. Only count works for a field without numbers",
          },
        },
        holds: "The values to show in each cell",
      },
    },
    effect: "change",
  },
} as const satisfies Record<string, ActionSpec>;
