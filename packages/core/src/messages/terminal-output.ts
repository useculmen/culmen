import type { MessageGroup } from "../translate.ts";

export const terminalOutputMessages = {
  "terminalOutput.running": "Running",
  "terminalOutput.succeeded": "Succeeded",
  "terminalOutput.failed": "Failed",
  "terminalOutput.jump": "Jump to the end",
  "terminalOutput.showAll": { one: "Show {count} line", other: "Show all {count} lines" },
  "terminalOutput.showLess": "Show fewer lines",
} as const satisfies MessageGroup;
