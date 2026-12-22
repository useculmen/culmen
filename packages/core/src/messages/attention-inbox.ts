import type { MessageGroup } from "../translate.ts";

export const attentionInboxMessages = {
  "attentionInbox.label": "Requests for you",
  "attentionInbox.approval": "Approval",
  "attentionInbox.question": "Question",
  "attentionInbox.blocks": {
    one: "{count} run waits for this",
    other: "{count} runs wait for this",
  },
  "attentionInbox.empty": "Nothing needs you right now.",
  "attentionInbox.arrived": "New request: {title}",
  "attentionInbox.arrivedMany": { other: "{count} new requests" },
} as const satisfies MessageGroup;
