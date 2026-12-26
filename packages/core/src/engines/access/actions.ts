import type { ActionSpec } from "../../contract.ts";

export const accessActions = {
  readAccess: {
    summary:
      "Read who has access and with which role, who is invited, the roles to choose from and the invitation that is being written",
    inputs: {},
    effect: "read",
  },
  draftInvite: {
    summary:
      "Fill in email addresses and a role for an invitation. A person checks it and presses Send",
    inputs: {
      emails: {
        type: "list",
        of: "string",
        required: true,
        holds: "The email addresses to add to the ones that are there",
      },
      role: { type: "string", holds: "The value of the role. Without it the role stays as it is" },
    },
    effect: "change",
  },
} as const satisfies Record<string, ActionSpec>;
