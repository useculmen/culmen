import type { MessageGroup } from "../translate.ts";

export const requestInboxMessages = {
  "requestInbox.label": "Requests for you",
  "requestInbox.approval": "Approval",
  "requestInbox.question": "Question",
  "requestInbox.form": "Form",
  "requestInbox.blocks": {
    one: "{count} run waits for this",
    other: "{count} runs wait for this",
  },
  "requestInbox.empty": "Nothing needs you right now.",
  "requestInbox.arrived": "New request: {title}",
  "requestInbox.arrivedMany": { other: "{count} new requests" },
} as const satisfies MessageGroup;
