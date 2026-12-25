import { agentStatusIcons, runStatuses, type RunStatus } from "../agent-progress.ts";
import { defineSpec } from "../spec.ts";
import { agentStatusMessages } from "../messages/agent-status.ts";

const run = {
  id: { type: "string", required: true, holds: "What tells the run apart from every other" },
  title: { type: "string", required: true, holds: "What the run works on" },
  status: {
    type: "option",
    options: runStatuses,
    required: true,
    holds: "What the run is doing",
  },
  agent: { type: "string", holds: "The name of the agent that runs it" },
  waiting: {
    type: "number",
    holds:
      "How many requests are open in the run and all runs below it. The sum of the runs below when left out",
  },
} as const;

const startedRuns = "The runs it started, with the same fields";

const row = (title: string, agent: string, status: RunStatus, waiting: string) =>
  `<span class="culmen-run-tree__run" data-status="${status}"><svg class="culmen-icon culmen-run-tree__icon" data-size="sm" aria-hidden="true"><use href="#${agentStatusIcons[status].name}"></use></svg><span class="culmen-run-tree__text"><span class="culmen-run-tree__title">${title}</span><span class="culmen-run-tree__agent">${agent}</span></span><span class="culmen-run-tree__status">${agentStatusMessages[`agentStatus.${status}`]}</span>${waiting && `<span class="culmen-run-tree__waiting">${waiting}</span>`}</span>`;

export default defineSpec({
  name: "RunTree",
  category: "agents",
  status: "beta",
  since: "0.4",
  summary:
    "Shows agent runs nested under the run that started them, with the status of each and how many requests wait for a person.",
  behavior: [
    "Every branch starts open, also one that appears later. `defaultExpanded` closes the other branches that are there at the start.",
    "Pressing a run selects it. The arrow beside it, or ArrowRight and ArrowLeft, opens and closes its branch.",
    "A closed branch counts every open request inside it. An open one counts only its own, because the runs below show theirs.",
    "Runs nest to any depth. The data an agent gives goes three levels deep.",
    "`runRows` from `@culmen/core/engines/runs` turns the state of the run log into `items`.",
  ],
  parts: {
    root: { element: "div" },
    run: { element: "span" },
    icon: { element: "svg" },
    text: { element: "span" },
    title: { element: "span" },
    agent: { element: "span" },
    status: { element: "span" },
    waiting: { element: "span" },
  },
  props: {},
  data: {
    items: {
      type: "list",
      required: true,
      of: {
        ...run,
        children: {
          type: "list",
          of: { ...run, children: { type: "list", of: run, holds: startedRuns } },
          holds: startedRuns,
        },
      },
      holds: "The runs that no other run started, each with the runs below it in `children`",
    },
  },
  state: {
    value: { type: "string | null", holds: "The id of the selected run" },
    expanded: { type: "string[]", holds: "The ids of the open branches" },
  },
  actions: {
    select: {
      summary: "Selects a run, so the person sees it",
      inputs: { value: { type: "string", required: true, holds: "The id of the run" } },
      effect: "change",
    },
    expand: {
      summary: "Opens exactly these branches and closes the others",
      inputs: {
        expanded: {
          type: "list",
          of: "string",
          required: true,
          holds: "The ids of the branches to show open",
        },
      },
      effect: "change",
    },
  },
  markup: {
    html: `<div aria-label="Runs" class="culmen-tree culmen-run-tree" role="tree"><div class="culmen-tree__item" role="treeitem" id="item-release" tabindex="0" aria-labelledby="label-release" aria-level="1" aria-posinset="1" aria-setsize="2" aria-expanded="true" aria-selected="true" data-level="1" data-branch data-expanded data-selected style="--tree-level:1"><span class="culmen-tree__label" id="label-release" data-level="1" data-branch data-expanded data-selected><span class="culmen-tree__indicator" aria-hidden="true" data-level="1" data-branch data-expanded data-selected></span>${row("Prepare release 2.4", "Release agent", "waiting", "1 to answer")}</span><div class="culmen-tree__group" role="group" id="group-release" data-open><div class="culmen-tree__item" role="treeitem" id="item-tests" tabindex="-1" aria-labelledby="label-tests" aria-level="2" aria-posinset="1" aria-setsize="1" aria-expanded="false" aria-selected="false" data-level="2" data-branch style="--tree-level:2"><span class="culmen-tree__label" id="label-tests" data-level="2" data-branch><span class="culmen-tree__indicator" aria-hidden="true" data-level="2" data-branch></span>${row("Fix the flaky upload test", "Test agent", "running", "2 to answer")}</span></div></div></div><div class="culmen-tree__item" role="treeitem" id="item-deps" tabindex="-1" aria-labelledby="label-deps" aria-level="1" aria-posinset="2" aria-setsize="2" aria-selected="false" data-level="1" style="--tree-level:1"><span class="culmen-tree__label" id="label-deps" data-level="1">${row("Update dependencies", "Upkeep agent", "canceled", "")}</span></div></div>`,
    slots: {},
    attributes: {},
  },
  dataAttributes: [
    "data-status",
    "data-level",
    "data-branch",
    "data-expanded",
    "data-selected",
    "data-open",
  ],
  cssVars: [
    "--culmen-run-tree-icon-size",
    "--culmen-tree-indent",
    "--culmen-tree-row-height",
    "--culmen-tree-selected-bg",
    "--culmen-tree-selected-fg",
  ],
  keyboard: {
    ArrowDown: "focus the next visible run",
    ArrowUp: "focus the previous visible run",
    ArrowRight: "open a branch, or focus the first run in it",
    ArrowLeft: "close a branch, or focus the run that started this one",
    Home: "focus the first run",
    End: "focus the last visible run",
    Enter: "select the run",
    Space: "select the run, or clear the selection",
    "*": "open the branches beside this one",
    Typing: "focus the next run whose title starts with that text",
  },
  a11y: {
    role: "tree",
    wcag: ["1.3.1", "1.4.1", "1.4.3", "1.4.11", "2.1.1", "2.3.3", "2.4.7", "2.5.8", "4.1.2"],
  },
  searchWords: ["subagents", "agent hierarchy", "multi agent"],
  useWhen: [
    "Agents start other agents, and a person needs to see who works on what and where a request comes from",
    "Picking the run whose conversation, plan or files show beside the tree",
  ],
  doNotUseWhen: [
    "A list of everything that waits for a person: use RequestInbox",
    "The steps one agent works through: use Plan",
    "Files, pages or categories: use Tree",
  ],
});
