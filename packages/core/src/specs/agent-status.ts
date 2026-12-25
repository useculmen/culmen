import { agentStatusIcons, runStatuses } from "../agent-progress.ts";
import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "AgentStatus",
  category: "agents",
  status: "beta",
  since: "0.3",
  summary:
    "Says in a few words what an agent is doing right now, with an icon for the status, and announces each change.",
  behavior: [
    "The icon is a circle when idle, a spinner while running, a pending ring while waiting, a check when done, an alert when failed, a pause sign when paused and a stop sign when canceled.",
  ],
  parts: {
    root: { element: "span" },
    icon: { element: "svg" },
    label: { element: "span" },
  },
  props: {
    status: { type: runStatuses, default: "idle" },
  },
  other: {
    label:
      "Text shown and announced in place of the default word for the status, such as Idle or Working",
  },
  spoken: {
    "The agent waits, finishes or fails": {
      says: { holds: "The label" },
      priority: "next",
      level: "brief",
    },
    "The status changes in another way": {
      says: { holds: "The label" },
      priority: "next",
      level: "full",
    },
  },
  markup: {
    html: `<span class="culmen-agent-status" role="status"><svg class="culmen-icon culmen-agent-status__icon" data-size="sm" aria-hidden="true"><use href="#${agentStatusIcons.idle.name}"></use></svg><span class="culmen-agent-status__label"></span></span>`,
    slots: { label: ".culmen-agent-status__label" },
    attributes: { status: "data-status" },
  },
  dataAttributes: ["data-status"],
  cssVars: ["--culmen-agent-status-icon-size", "--culmen-agent-status-icon-color"],
  keyboard: {},
  a11y: { role: "status", wcag: ["1.3.1", "1.4.1", "1.4.11", "2.3.3", "4.1.3"] },
  searchWords: ["agent state", "working indicator"],
  useWhen: [
    "A header, sidebar row or card shows whether an agent is working, waiting for the person or finished",
  ],
  doNotUseWhen: [
    "Showing the steps of the work: use Plan",
    "Showing one tool call and its result: use ToolCall",
    "Labeling a thing with a fixed category: use Badge",
  ],
});
