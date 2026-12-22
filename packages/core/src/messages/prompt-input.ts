import type { MessageGroup } from "../translate.ts";

export const promptInputMessages = {
  "promptInput.submit": "Send",
  "promptInput.stop": "Stop",
  "promptInput.attach": "Attach files",
  "promptInput.removeFile": "Remove {name}",
  "promptInput.options": "Options",
  "promptInput.model": "Model",
} as const satisfies MessageGroup;
