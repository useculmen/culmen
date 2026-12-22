import type { MessageGroup } from "../translate.ts";

export const diffViewMessages = {
  "diffView.change": "{label}, line {line}",
  "diffView.keep": "Keep",
  "diffView.keepChange": "Keep {change}",
  "diffView.undo": "Undo",
  "diffView.undoChange": "Undo {change}",
  "diffView.open": "To review",
  "diffView.saving": "Saving",
  "diffView.kept": "Kept",
  "diffView.undone": "Undone",
  "diffView.problem": "Not saved",
  "diffView.conflict": "The file changed since this was suggested. Look again, then try once more.",
  "diffView.result": "{label}: {result}",
  "diffView.results": { one: "{count} change: {result}", other: "{count} changes: {result}" },
  "diffView.unchanged": {
    one: "{count} unchanged line, {start}",
    other: "{count} unchanged lines, {start} to {end}",
  },
} as const satisfies MessageGroup;
