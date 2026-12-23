import type { MessageGroup } from "../translate.ts";

export const memoryPanelMessages = {
  "memoryPanel.label": "What the agent remembers",
  "memoryPanel.empty": "Nothing yet.",
  "memoryPanel.remember": "Remember new things",
  "memoryPanel.add": "Add",
  "memoryPanel.write": "What should the agent remember?",
  "memoryPanel.edit": "Change",
  "memoryPanel.editItem": "Change: {text}",
  "memoryPanel.forget": "Forget",
  "memoryPanel.forgetItem": "Forget: {text}",
  "memoryPanel.save": "Save",
  "memoryPanel.cancel": "Cancel",
  "memoryPanel.failed": "Not saved. Try again.",
} as const satisfies MessageGroup;
