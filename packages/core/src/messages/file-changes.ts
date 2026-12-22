import type { MessageGroup } from "../translate.ts";

export const fileChangesMessages = {
  "fileChanges.summary": { one: "{count} file changed", other: "{count} files changed" },
  "fileChanges.added": "Added",
  "fileChanges.modified": "Modified",
  "fileChanges.deleted": "Deleted",
  "fileChanges.renamed": "Renamed",
} as const satisfies MessageGroup;
