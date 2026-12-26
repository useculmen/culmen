import type { BlockSpec } from "./index.ts";

export default {
  name: "Multi-step form",
  summary:
    "A request split into steps, with dates, file upload, an error summary for invalid fields and a review step. An agent can fill it in with one call, and a person approves before it is sent.",
  components: [
    "approval-request",
    "change-review",
    "date-range-picker",
    "file-upload",
    "form",
    "heading",
  ],
  actions: {
    readRequest: {
      summary: "Read the answers so far, on every step, and what is still missing",
      inputs: {},
      effect: "read",
    },
    fillRequest: {
      summary: "Fill in answers on any step. Answers that are left out stay as they are",
      inputs: {
        name: { type: "string", holds: "The full name of the person who asks for leave" },
        email: { type: "string", holds: "Their work email" },
        team: { type: "string", holds: "Their team" },
        leave: {
          type: "list",
          of: "string",
          most: 2,
          holds: "The first and the last day of leave, both as YYYY-MM-DD",
        },
        cover: { type: "string", holds: "Who picks up their work, and how" },
      },
      effect: "change",
    },
    sendRequest: {
      summary: "Send the leave request",
      inputs: {},
      effect: "consequential",
    },
  },
} as const satisfies BlockSpec;
