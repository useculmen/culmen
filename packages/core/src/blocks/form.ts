import type { DataSpec } from "../contract.ts";
import type { BlockSpec } from "./index.ts";

const day = { type: "string", holds: "A date, as YYYY-MM-DD" } as const satisfies DataSpec;

export default {
  name: "Multi-step form",
  summary:
    "A request split into steps, with dates, file upload, an error summary for invalid fields and a review step. An agent can fill it in with one call, and a person approves before it is sent.",
  components: [
    "approval-request",
    "button",
    "card",
    "change-review",
    "date-range-picker",
    "description-list",
    "error-summary",
    "file-upload",
    "native-select",
    "stepper",
    "text-area",
    "text-field",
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
        firstDay: { ...day, holds: "The first day of leave, as YYYY-MM-DD" },
        lastDay: { ...day, holds: "The last day of leave, as YYYY-MM-DD" },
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
