import type { MessageGroup } from "../translate.ts";

export const aiLabelMessages = {
  "aiLabel.written": "Written by AI",
  "aiLabel.edited": "Edited by AI",
  "aiLabel.made": "Made with AI",
  "aiLabel.low": "The agent is not sure",
  "aiLabel.medium": "The agent is fairly sure",
  "aiLabel.high": "The agent is sure",
} as const satisfies MessageGroup;
