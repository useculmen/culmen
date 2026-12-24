import type { MessageGroup } from "../translate.ts";

export const messagePartsMessages = {
  "messageParts.input": "Input",
  "messageParts.output": "Output",
  "messageParts.image": "Image",
  "messageParts.audio": "Audio",
  "messageParts.video": "Video",
  "messageParts.document": "Document",
  "messageParts.open": "Open {name}",
} as const satisfies MessageGroup;
