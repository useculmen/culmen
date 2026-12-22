import type { MessageGroup } from "../translate.ts";

export const terminalOutputMessages = {
  "terminalOutput.running": "Running",
  "terminalOutput.succeeded": "Succeeded",
  "terminalOutput.failed": "Failed",
} as const satisfies MessageGroup;
