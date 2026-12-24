import type { MessageGroup } from "../translate.ts";

export const approvalRequestMessages = {
  "approvalRequest.approve": "Allow",
  "approvalRequest.confirm": "Confirm: {action}",
  "approvalRequest.confirmPrompt": "Check the details, then confirm.",
  "approvalRequest.deny": "Deny",
  "approvalRequest.revise": "Request changes",
  "approvalRequest.outside": "Since your last prompt, the agent read: {sources}",
  "approvalRequest.outdated":
    "You can't allow this, because what it is about has changed. Ask the agent to check it again.",
  "approvalRequest.missing": "You can't allow this, because what it is about is gone.",
  "approvalRequest.unknown": "What this is about can't be checked here. It may have changed.",
  "approvalRequest.undoPossible": "This can be undone.",
  "approvalRequest.undoImpossible": "This cannot be undone.",
  "approvalRequest.edit": "Edit",
  "approvalRequest.editDone": "Done",
  "approvalRequest.editField": "What will run",
  "approvalRequest.editHelp": "Press Done to check your change before you allow it.",
  "approvalRequest.edited": "You changed this.",
  "approvalRequest.restore": "Use the original",
  "approvalRequest.hidden":
    "This has characters that are normally invisible. They show here as codes, such as U+200B.",
  "approvalRequest.always": "Always allow",
  "approvalRequest.never": "Never allow",
  "approvalRequest.sending": "Sending your answer.",
  "approvalRequest.failed": "The agent did not get your answer.",
  "approvalRequest.approveFailed": "You allowed this, but the agent did not get your answer.",
  "approvalRequest.denyFailed": "You denied this, but the agent did not get your answer.",
  "approvalRequest.reviseFailed": "You asked for changes, but the agent did not get your answer.",
  "approvalRequest.retry": "Send again",
  "approvalRequest.rule": "A lasting choice applies to: {rule}",
} as const satisfies MessageGroup;
