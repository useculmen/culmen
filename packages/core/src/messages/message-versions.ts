import type { MessageGroup } from "../translate.ts";

export const messageVersionsMessages = {
  "messageVersions.label": "Versions",
  "messageVersions.previous": "Previous version",
  "messageVersions.next": "Next version",
  "messageVersions.status": "Version {current} of {total}",
} as const satisfies MessageGroup;
