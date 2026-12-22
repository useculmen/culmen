import type { MessageGroup } from "../translate.ts";

export const approvalRequestMessages = {
  "approvalRequest.approve": "Allow",
  "approvalRequest.confirm": "Confirm: {action}",
  "approvalRequest.confirmPrompt": "Check the details, then confirm.",
  "approvalRequest.deny": "Deny",
  "approvalRequest.revise": "Request changes",
  "approvalRequest.undoPossible": "This can be undone.",
  "approvalRequest.undoImpossible": "This cannot be undone.",
  "approvalRequest.alwaysAllow": "Always allow",
} as const satisfies MessageGroup;
