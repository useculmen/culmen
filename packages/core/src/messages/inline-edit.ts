import type { MessageGroup } from "../translate.ts";

export const inlineEditMessages = {
  "inlineEdit.edit": "Edit {label}",
  "inlineEdit.required": "Enter {label}",
} as const satisfies MessageGroup;
