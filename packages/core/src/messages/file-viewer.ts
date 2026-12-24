import type { MessageGroup } from "../translate.ts";

export const fileViewerMessages = {
  "fileViewer.loading": "Loading {name}",
  "fileViewer.failed": "{name} did not load.",
  "fileViewer.large": "{name} is too large to show here.",
  "fileViewer.unsupported": "{name} has no preview.",
  "fileViewer.download": "Download",
  "fileViewer.more": "Only the start of the file shows here.",
} as const satisfies MessageGroup;
