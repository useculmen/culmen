import type { MessageGroup } from "../translate.ts";

export const promptInputMessages = {
  "promptInput.submit": "Send",
  "promptInput.stop": "Stop",
  "promptInput.attach": "Attach files",
  "promptInput.removeFile": "Remove {name}",
  "promptInput.options": "Options",
  "promptInput.model": "Model",
  "promptInput.addToQueue": "Send after this response",
  "promptInput.queue": "Messages to send next",
  "promptInput.queued": { one: "{count} message waits", other: "{count} messages wait" },
  "promptInput.sendNow": "Send now",
  "promptInput.sendQueued": "Send now: {text}",
  "promptInput.queuedActions": "Change or remove: {text}",
  "promptInput.editQueued": "Edit",
  "promptInput.moveUp": "Move up",
  "promptInput.moveDown": "Move down",
  "promptInput.movedInQueue": "Moved to {place} of {count}.",
  "promptInput.removeQueued": "Remove",
  "promptInput.unqueue": "Remove from the queue: {text}",
} as const satisfies MessageGroup;
