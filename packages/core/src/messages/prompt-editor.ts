import type { MessageGroup } from "../translate.ts";

export const promptEditorMessages = {
  "promptEditor.mentions": "Mentions",
  "promptEditor.commands": "Commands",
  "promptEditor.mention": "mention",
  "promptEditor.command": "command",
  "promptEditor.pendingToken": "{type}, loading",
  "promptEditor.unresolvedToken": "{type}, unresolved",
  "promptEditor.loading": "Loading",
  "promptEditor.options": {
    one: "{count} option. Enter to insert it.",
    other: "{count} options. Up and Down to choose, Enter to insert.",
  },
  "promptEditor.completion": "Suggestion, Tab to accept, Escape to dismiss: {text}",
  "promptEditor.completionInserted": "Inserted {text}",
  "promptEditor.suggestions": "Suggested prompts",
  "promptEditor.pastedFile": "Pasted text.txt",
  "promptEditor.formatting": "Formatting",
  "promptEditor.bold": "Bold",
  "promptEditor.italic": "Italic",
  "promptEditor.strikethrough": "Strikethrough",
  "promptEditor.code": "Code",
  "promptEditor.link": "Link",
  "promptEditor.list": "Bulleted list",
  "promptEditor.list-numbers": "Numbered list",
  "promptEditor.quote": "Quote",
  "promptEditor.pastedAsFile": "The pasted text was attached as {name}",
} as const satisfies MessageGroup;
