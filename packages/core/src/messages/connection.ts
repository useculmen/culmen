import type { MessageGroup } from "../translate.ts";

export const connectionMessages = {
  "connection.live": "Connected again",
  "connection.catching-up": "Catching up",
  "connection.offline": "Offline. Trying to connect again",
} as const satisfies MessageGroup;
