import type { MessageGroup } from "../translate.ts";

export const branchMessages = {
  "branch.label": "Versions",
  "branch.previous": "Previous version",
  "branch.next": "Next version",
  "branch.status": "Version {current} of {total}",
} as const satisfies MessageGroup;
