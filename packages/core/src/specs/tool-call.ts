import { defineSpec } from "../spec.ts";
import { toolCallIcons, toolCallStatuses } from "../tool-call.ts";

export default defineSpec({
  name: "ToolCall",
  category: "agents",
  status: "beta",
  since: "0.1",
  summary:
    "One tool the agent runs, with its status as an icon and in words and its input and output in a disclosure.",
  behavior: [
    "The icon spins while the input streams or the tool runs, and shows pending, success, error, blocked or stop once it waits for approval, succeeds, fails, is denied or is canceled.",
    "A call that is done shows only the check. The word stays for a screen reader, and `data-quiet` marks that it is hidden. A `statusLabel` of your own always shows.",
    "Put two or more calls in a row in a ToolCallGroup, as MessageParts does, so that they fold into one line.",
  ],
  parts: {
    root: { element: "details" },
    summary: { element: "summary" },
    tool: { element: "span" },
    icon: { element: "svg" },
    status: { element: "span" },
    body: { element: "div" },
  },
  props: {
    status: { type: toolCallStatuses, default: "running" },
  },
  state: {
    open: { type: "boolean", holds: "Whether the call's details are expanded" },
  },
  other: {
    tool: "Name of the tool, shown and announced with the status",
    statusLabel:
      "Text in place of the default word for the status; with it, the status of a done call shows too",
    onToggle:
      "Runs each time the native details element opens or closes, with its toggle event, before onOpenChange",
  },
  spoken: {
    "The call waits for approval, fails or is denied": {
      says: { holds: "The tool and its status" },
      priority: "next",
      level: "brief",
    },
    "The status changes in another way": {
      says: { holds: "The tool and its status" },
      priority: "next",
      level: "full",
    },
  },
  markup: {
    html: `<details class="culmen-tool-call"><summary class="culmen-tool-call__summary"><span class="culmen-tool-call__tool"></span><svg class="culmen-icon culmen-tool-call__icon" data-size="sm" aria-hidden="true"><use href="#${toolCallIcons.running.name}"></use></svg><span class="culmen-tool-call__status" role="status"></span></summary><div class="culmen-tool-call__body"></div></details>`,
    slots: {
      tool: ".culmen-tool-call__tool",
      statusLabel: ".culmen-tool-call__status",
      children: ".culmen-tool-call__body",
    },
    attributes: { status: "data-status" },
  },
  dataAttributes: ["data-status", "data-quiet"],
  cssVars: ["--culmen-tool-call-bg", "--culmen-tool-call-border", "--culmen-tool-call-status-fg"],
  keyboard: { Enter: "toggle the input and output", Space: "toggle the input and output" },
  a11y: { role: "group", wcag: ["1.4.1", "1.4.3", "1.4.11", "2.1.1", "2.3.3", "4.1.2", "4.1.3"] },
  searchWords: ["function call", "tool use", "tool result"],
  useWhen: [
    "Showing a tool the agent calls inside a response, such as a search or a file write, in every status from preparing to done",
  ],
  doNotUseWhen: [
    "Asking the person to allow a tool before it runs: use ApprovalRequest, which ToolCall shows while its status is waiting",
    "Showing several calls in a row: put them in a ToolCallGroup",
    "Showing the agent's reasoning: use Reasoning",
  ],
});
