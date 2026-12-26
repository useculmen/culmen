import type { BlockSpec } from "./index.ts";

export default {
  name: "Document with an agent",
  summary:
    "A document that a person writes and an agent helps with. The person asks in a conversation beside it, and the agent's changes wait inside the text until the person keeps or undoes them. Share opens who has access.",
  components: [
    "access-list",
    "agent-status",
    "conversation",
    "dialog",
    "document-editor",
    "heading",
    "message",
    "prompt-editor",
    "resizable",
    "suggestions",
    "tabs",
  ],
  actions: {
    readDocument: {
      summary: "Read the document as Markdown, and the changes that wait for the person",
      inputs: {},
      effect: "read",
    },
    suggestChanges: {
      summary:
        "Suggest changes to the document. Each one waits inside the text until the person keeps or undoes it",
      inputs: {
        changes: {
          type: "list",
          required: true,
          of: {
            before: {
              type: "string",
              required: true,
              holds:
                "The exact Markdown to replace. It must occur once in the document. Empty fits only an empty document",
            },
            after: {
              type: "string",
              required: true,
              holds: "The Markdown to put there. Empty text removes it",
            },
            label: { type: "string", holds: "Why, in a few words" },
          },
          holds: "The changes, each as small as it can be",
        },
      },
      effect: "change",
    },
  },
} as const satisfies BlockSpec;
