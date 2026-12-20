import { defineSpec } from "../index.ts";
import { toolCallStates } from "../tool-call.ts";

export default defineSpec({
  name: "ToolCall",
  category: "agentic",
  status: "beta",
  summary:
    "One tool the assistant runs, with its state in text and its input and output in a disclosure.",
  parts: {
    root: { element: "details" },
    summary: { element: "summary" },
    tool: { element: "span" },
    status: { element: "span" },
    body: { element: "div" },
  },
  props: {
    state: { type: toolCallStates, default: "running" },
  },
  state: {
    open: { type: "boolean", holds: "Whether the call's details are expanded" },
  },
  markup: {
    html: '<details class="culmen-tool-call"><summary class="culmen-tool-call__summary"><span class="culmen-tool-call__tool"></span><span class="culmen-tool-call__status" role="status"></span></summary><div class="culmen-tool-call__body"></div></details>',
    slots: {
      tool: ".culmen-tool-call__tool",
      statusLabel: ".culmen-tool-call__status",
      children: ".culmen-tool-call__body",
    },
    attributes: { state: "data-state" },
  },
  dataAttributes: ["data-state"],
  cssVars: ["--culmen-tool-call-bg", "--culmen-tool-call-border", "--culmen-tool-call-status-fg"],
  keyboard: { Enter: "toggle the input and output", Space: "toggle the input and output" },
  a11y: { role: "group", wcag: ["1.4.1", "1.4.3", "2.1.1", "4.1.2", "4.1.3"] },
  useWhen: [
    "Showing a tool the assistant calls inside a reply, such as a search or a file write, in every state from preparing to done",
  ],
  doNotUseWhen: [
    "Asking the person to allow a tool before it runs: use ApprovalRequest, which ToolCall shows in its awaiting-approval state",
    "Showing the assistant's reasoning: use Reasoning",
  ],
});
