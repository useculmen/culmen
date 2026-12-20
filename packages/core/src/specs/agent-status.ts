import { defineSpec } from "../index.ts";

export default defineSpec({
  name: "AgentStatus",
  category: "agentic",
  status: "beta",
  summary:
    "Says in a few words what an agent is doing right now, with a dot whose shape changes with the state, and announces each change.",
  parts: {
    root: { element: "span" },
    dot: { element: "span" },
    label: { element: "span" },
  },
  props: {
    state: {
      type: ["idle", "working", "waiting", "done", "error", "paused"],
      default: "idle",
    },
  },
  markup: {
    html: '<span class="culmen-agent-status" role="status"><span class="culmen-agent-status__dot" aria-hidden="true"></span><span class="culmen-agent-status__label"></span></span>',
    slots: { label: ".culmen-agent-status__label" },
    attributes: { state: "data-state" },
  },
  dataAttributes: ["data-state"],
  cssVars: ["--culmen-agent-status-dot-size", "--culmen-agent-status-dot-color"],
  keyboard: {},
  a11y: { role: "status", wcag: ["1.3.1", "1.4.1", "1.4.11", "2.3.3", "4.1.3"] },
  useWhen: [
    "A header, sidebar row or card shows whether an agent is working, waiting for the person or finished",
  ],
  doNotUseWhen: [
    "Showing the steps of the work: use Plan",
    "Showing one tool call and its result: use ToolCall",
    "Labeling a thing with a fixed category: use Badge",
  ],
});
