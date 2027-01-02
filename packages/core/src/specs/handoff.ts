import { handoffStatuses } from "../handoff.ts";
import { defineSpec } from "../spec.ts";

const icon = (name: string, className = "") =>
  `<svg class="culmen-icon${className}" data-size="sm" aria-hidden="true"><use href="#${name}"></use></svg>`;

const button = (part: string, variant: string, label: string) =>
  `<button type="button" class="culmen-button culmen-handoff__${part}" data-variant="${variant}" data-size="sm"><span class="culmen-button__label">${label}</span></button>`;

export default defineSpec({
  name: "Handoff",
  category: "agents",
  status: "beta",
  since: "0.4",
  summary:
    "Passes work from an agent to a person or to another agent, with what the next one has to know, and shows who has it and when it comes back.",
  behavior: [
    "Leave `to` out when the person who reads it is the one asked. Only then does it offer buttons. With `to`, it records a handoff between others.",
    "Take over makes the status running, Give back makes it done and Decline makes it denied. Each can be refused with `details.cancel()`, and `status` works alone or controlled.",
    "Give back comes with an optional note for the agent. It reaches `onStatusChange` as `details.note`, and stays in the field when the change is refused.",
    "Take over and Give back are the same button, so focus stays on it. A second press of a double click does nothing. When the last button goes, focus moves to the status.",
  ],
  parts: {
    root: { element: "section" },
    title: { element: "p" },
    people: { element: "p" },
    from: { element: "span" },
    to: { element: "span" },
    status: { element: "p" },
    description: { element: "p" },
    note: { element: "p" },
    field: { element: "div" },
    actions: { element: "div" },
    primary: { element: "button" },
    decline: { element: "button" },
  },
  props: {},
  needsApp: true,
  data: {
    title: { type: "string", required: true, holds: "What the next one has to do" },
    from: { type: "string", required: true, holds: "The name of who hands the work over" },
    to: { type: "string", holds: "The name of who gets it. Leave out for the person who reads it" },
    description: { type: "string", holds: "What the next one has to know to go on" },
    note: { type: "string", holds: "What came back with the work, once it is done" },
    status: { type: "option", options: handoffStatuses, holds: "How far the handoff is" },
  },
  other: {
    defaultStatus: "Status to start from when status is left out, waiting by default",
    onStatusChange:
      "Runs on Take over, Give back and Decline with the new status, and on Give back the note in details.note; details.cancel() refuses it",
  },
  spoken: {
    "The handoff is taken over, given back or declined": {
      says: { holds: "The status line" },
      priority: "next",
      level: "brief",
    },
  },
  markup: {
    html: `<section class="culmen-handoff" aria-labelledby="title" data-status="waiting"><p class="culmen-handoff__title" id="title">Sign in to the supplier portal</p><p class="culmen-handoff__people"><span class="culmen-handoff__from">Order agent</span><svg class="culmen-icon" data-size="sm" role="img" aria-label="to"><use href="#arrow-right"></use></svg><span class="culmen-handoff__to">You</span></p><p class="culmen-handoff__status" role="status" tabindex="-1">${icon("pending")}<span>Waiting for you</span></p><p class="culmen-handoff__description">The portal asks for a code from your phone.</p><div class="culmen-handoff__actions">${button("primary", "solid", "Take over")}${button("decline", "ghost", "Decline")}</div></section>`,
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-status"],
  cssVars: ["--culmen-handoff-bg", "--culmen-handoff-border"],
  keyboard: { Tab: "reach the note and the buttons", Enter: "press the focused button" },
  a11y: { role: "region", wcag: ["1.3.1", "1.4.1", "2.1.1", "2.4.3", "2.5.8", "4.1.3"] },
  searchWords: ["escalation", "transfer to human"],
  useWhen: [
    "An agent cannot or may not go on, and a person has to do a step in its place",
    "One agent passes its work to another, and the conversation should say so",
  ],
  doNotUseWhen: [
    "The agent only needs a yes or a no before it acts: use ApprovalRequest",
    "The agent needs an answer to go on: use Question",
    "The agent starts a helper and stays in charge of it: use RunTree",
  ],
});
