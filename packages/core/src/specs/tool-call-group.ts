import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "ToolCallGroup",
  category: "agents",
  status: "beta",
  since: "0.6",
  summary:
    "Several tool calls in a row, folded into one line that says how many steps there are, what runs now and what went wrong. Opening the line shows the calls.",
  behavior: [
    "Give it the `calls`, each with an `id`, a `tool` and a `status`, and a function that draws one call, such as a ToolCall.",
    "The line counts the steps and names the tool that runs. When every call is done it shows a check, and the time when you pass `duration`. It never works out a time by itself.",
    "The line says in words how many calls failed, were denied or canceled, or wait for you.",
    "A call that waits for a person stays in view below the line, so its answer is never behind a press.",
    "One call shows alone, without a line. When a second call joins it, the first keeps its element, and it stays in view if a person has it open or has the focus in it. Opening and closing the line folds it.",
  ],
  parts: {
    root: { element: "div" },
    line: { element: "button" },
    icon: { element: "svg" },
    label: { element: "span" },
    activity: { element: "span" },
    outcome: { element: "span" },
    done: { element: "span" },
    call: { element: "div" },
  },
  props: {},
  state: {
    open: { type: "boolean", holds: "Whether the line is open and shows every call" },
  },
  other: {
    calls:
      "The tool calls of the group, in order, each with an id, tool and status; a single one shows with no group line",
    duration: "How long the calls took together, in seconds, shown once all have ended",
  },
  spoken: {
    "A call fails or is denied": {
      says: { holds: "The tool and its status, or how many calls failed and were denied" },
      priority: "next",
      level: "brief",
    },
    "Another tool runs, or every call is over": {
      says: {
        holds:
          "How many steps there are, and the tool that runs, or the time and how many calls were canceled",
      },
      priority: "next",
      level: "full",
    },
    "A call waits for approval": {
      says: { holds: "The tool and its status, from the ToolCall itself" },
      priority: "next",
      level: "brief",
    },
  },
  markup: {
    html: '<div class="culmen-tool-call-group" data-status="done"><button class="culmen-tool-call-group__line" type="button" aria-expanded="false"><svg class="culmen-icon culmen-tool-call-group__icon" data-size="sm" aria-hidden="true"><use href="#success"></use></svg><span class="culmen-tool-call-group__label">2 steps, 12s</span><span class="culmen-tool-call-group__done">Done</span></button><div class="culmen-tool-call-group__call" hidden=""><details class="culmen-tool-call" data-status="done" data-quiet=""><summary class="culmen-tool-call__summary"><span class="culmen-tool-call__tool">read_file</span><svg class="culmen-icon culmen-tool-call__icon" data-size="sm" aria-hidden="true"><use href="#success"></use></svg><span class="culmen-tool-call__status" role="status">Done</span></summary><div class="culmen-tool-call__body">Input</div></details></div><div class="culmen-tool-call-group__call" hidden=""><details class="culmen-tool-call" data-status="done" data-quiet=""><summary class="culmen-tool-call__summary"><span class="culmen-tool-call__tool">search_docs</span><svg class="culmen-icon culmen-tool-call__icon" data-size="sm" aria-hidden="true"><use href="#success"></use></svg><span class="culmen-tool-call__status" role="status">Done</span></summary><div class="culmen-tool-call__body">Input</div></details></div></div>',
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-status"],
  cssVars: [
    "--culmen-tool-call-group-fg",
    "--culmen-tool-call-group-gap",
    "--culmen-tool-call-group-icon-fg",
  ],
  keyboard: {
    Enter: "on the line, show or fold the calls",
    Space: "on the line, show or fold the calls",
  },
  a11y: {
    role: "none",
    wcag: ["1.4.1", "1.4.3", "1.4.10", "2.1.1", "2.3.3", "2.4.3", "2.5.8", "4.1.2", "4.1.3"],
  },
  searchWords: ["tool calls", "grouped tools"],
  useWhen: [
    "Showing two or more tool calls in a row in a response, so that a long run of them takes one line",
    "Drawing tool calls yourself, without MessageParts, which already uses it",
  ],
  doNotUseWhen: [
    "Showing one tool call: use ToolCall",
    "Showing the steps the agent plans to take: use Plan",
    "Showing a whole run over time, with its helpers: use RunTimeline or RunTree",
  ],
});
