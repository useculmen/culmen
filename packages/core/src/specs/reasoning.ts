import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Reasoning",
  category: "conversation",
  status: "beta",
  since: "0.1",
  summary:
    "The agent's reasoning for a response, collapsed by default, with how long it took in the summary.",
  parts: {
    root: { element: "details" },
    summary: { element: "summary" },
    content: { element: "div" },
  },
  props: {
    streaming: { type: "boolean", default: false },
  },
  state: {
    open: { type: "boolean", holds: "Whether the reasoning is expanded" },
  },
  other: {
    duration: "How long the reasoning took, in seconds, shown rounded once streaming ends",
    label: "Summary line in place of the default, which says Reasoning and then how long it took",
    onToggle:
      "Runs each time the native details element opens or closes, with its toggle event, before onOpenChange",
  },
  markup: {
    html: '<details class="culmen-reasoning"><summary class="culmen-reasoning__summary"></summary><div class="culmen-reasoning__content"></div></details>',
    slots: {
      label: ".culmen-reasoning__summary",
      children: ".culmen-reasoning__content",
    },
    attributes: { streaming: ["data-streaming", "aria-busy"] },
  },
  dataAttributes: ["data-streaming"],
  cssVars: ["--culmen-reasoning-fg", "--culmen-reasoning-rule"],
  keyboard: { Enter: "toggle the reasoning", Space: "toggle the reasoning" },
  a11y: { role: "group", wcag: ["1.4.3", "2.1.1", "2.2.2", "4.1.2"] },
  searchWords: ["thinking", "chain of thought", "thoughts", "agent thinking"],
  useWhen: [
    "Showing the reasoning a model produced before its response, inside that response's Message",
  ],
  doNotUseWhen: [
    "Showing a tool the agent ran: use ToolCall",
    "Showing the steps the agent plans to take: use Plan",
  ],
});
