import type { MessageGroup } from "../translate.ts";

export const agentStatusMessages = {
  "agentStatus.idle": "Idle",
  "agentStatus.running": "Working",
  "agentStatus.waiting": "Waiting for you",
  "agentStatus.done": "Done",
  "agentStatus.failed": "Stopped on an error",
  "agentStatus.paused": "Paused",
  "agentStatus.canceled": "Canceled",
} as const satisfies MessageGroup;
