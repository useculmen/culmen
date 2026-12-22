import type { MessageGroup } from "../translate.ts";

export const mcpAppFrameMessages = {
  "mcpAppFrame.loading": "Loading the app",
  "mcpAppFrame.failed": "The app did not load",
} as const satisfies MessageGroup;
