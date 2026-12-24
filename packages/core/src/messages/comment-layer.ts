import type { MessageGroup } from "../translate.ts";

export const commentLayerMessages = {
  "commentLayer.pick": "Pick what to comment on",
  "commentLayer.commentOn": "Comment on {label}",
  "commentLayer.thread": "Comment by {author} on {label}",
  "commentLayer.unread": "Unread comment by {author} on {label}",
} as const satisfies MessageGroup;
