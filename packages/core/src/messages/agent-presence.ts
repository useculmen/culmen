import type { MessageGroup } from "../translate.ts";

export const agentPresenceMessages = {
  "agentPresence.unnamed": "Agent",
  "agentPresence.running": "{agent} is using this page",
  "agentPresence.waiting": "{agent} is waiting for you",
} as const satisfies MessageGroup;
