import { agentStatusIcons, runStatuses, type RunStatus } from "../agent-progress.ts";
import { defineSpec } from "../spec.ts";
import { agentStatusMessages } from "../messages/agent-status.ts";

const row = {
  id: { type: "string", required: true, holds: "What tells the row apart from every other" },
  title: { type: "string", required: true, holds: "What the run works on, or the tool it calls" },
  kind: {
    type: "option",
    options: ["run", "tool-call"],
    holds: "What the row shows. A run when left out",
  },
  status: {
    type: "option",
    options: runStatuses,
    required: true,
    holds: "What it is doing at the end of the timeline",
  },
  start: { type: "number", required: true, holds: "When it started, in milliseconds" },
  spans: {
    type: "list",
    required: true,
    of: {
      status: {
        type: "option",
        options: runStatuses,
        required: true,
        holds: "What it was doing",
      },
      start: { type: "number", required: true, holds: "When that began, in milliseconds" },
      end: {
        type: "number",
        holds: "When that ended, in milliseconds. It still goes on when left out",
      },
    },
    holds: "What it did, in order",
  },
  agent: { type: "string", holds: "The name of the agent that runs it" },
} as const;

const inside = "The runs and tool calls it started, with the same fields";

const span = (status: RunStatus, at: number, length: number) =>
  `<span class="culmen-run-timeline__span" data-status="${status}" style="--culmen-run-timeline-at:${at};--culmen-run-timeline-length:${length}"></span>`;

const tick = (label: string, at: number) =>
  `<span class="culmen-run-timeline__tick" style="--culmen-run-timeline-at:${at}">${label}</span>`;

interface Drawn {
  title: string;
  agent?: string;
  status: RunStatus;
  duration: string;
  label: string;
  spans: string;
  attributes: string;
  data: string;
}

const drawnRow = ({ title, agent, status, duration, label, spans, attributes, data }: Drawn) =>
  `<div class="culmen-run-timeline__row" role="row" ${attributes} ${data}><div class="culmen-run-timeline__name" role="rowheader" tabindex="-1" ${data}><span class="culmen-run-timeline__indicator" aria-hidden="true" ${data}></span><svg class="culmen-icon culmen-run-timeline__icon" data-size="sm" data-status="${status}" aria-hidden="true"><use href="#${agentStatusIcons[status].name}"></use></svg><span class="culmen-run-timeline__text"><span class="culmen-run-timeline__title">${title}</span>${agent ? `<span class="culmen-run-timeline__agent">${agent}</span>` : ""}</span><span class="culmen-run-timeline__status">${agentStatusMessages[`agentStatus.${status}`]}</span><span class="culmen-run-timeline__duration">${duration}</span></div><div class="culmen-run-timeline__bar" role="gridcell" tabindex="-1" aria-label="${label}" ${data}>${spans}</div></div>`;

const lead = drawnRow({
  title: "Prepare release 2.4",
  agent: "Release agent",
  status: "waiting",
  duration: "10m",
  label: `Starts 0 seconds into the run, lasts 10 minutes. ${agentStatusMessages["agentStatus.running"]}: 4 minutes. ${agentStatusMessages["agentStatus.failed"]}: 1 minute. ${agentStatusMessages["agentStatus.waiting"]}: 5 minutes`,
  spans:
    span("running", 0, 240_000) +
    span("failed", 240_000, 60_000) +
    span("waiting", 300_000, 300_000),
  attributes:
    'tabindex="0" aria-level="1" aria-posinset="1" aria-setsize="1" aria-expanded="true" aria-selected="true" style="--waterfall-level:1"',
  data: 'data-level="1" data-branch data-expanded data-selected',
});

const helper = drawnRow({
  title: "Fix the upload test",
  status: "done",
  duration: "2m",
  label: "Starts 1 minute into the run, lasts 2 minutes. Working: 2 minutes",
  spans: span("running", 60_000, 120_000),
  attributes:
    'tabindex="-1" aria-level="2" aria-posinset="1" aria-setsize="1" aria-expanded="false" style="--waterfall-level:2"',
  data: 'data-level="2" data-branch',
});

export default defineSpec({
  name: "RunTimeline",
  category: "agents",
  status: "beta",
  since: "0.4",
  summary:
    "Shows when each agent run and tool call worked, waited and failed, on one time axis. A person can move along it to any moment.",
  behavior: [
    "`runTimelineRows` from `@culmen/core/engines/runs` turns the state of the run log into `items`, and `createRunReplay` gives the state of every run at the moment in `time`.",
    "The handle and its line appear when `time` or `defaultTime` is set.",
    "The axis runs from the earliest start to the latest end. Set `end` to the current time while a run goes on, so its open spans grow.",
    "A branch with runs in it starts open, and one with only tool calls starts closed. `defaultExpanded` sets which branches start open.",
    "Work is solid, waiting is striped, a pause is hollow and a failure is taller than the rest, so no status depends on color.",
    "Each name moves above its bar when the timeline is narrow.",
  ],
  parts: {
    root: { element: "div" },
    header: { element: "div" },
    axis: { element: "div" },
    tick: { element: "span" },
    seek: { element: "input" },
    rows: { element: "div" },
    row: { element: "div" },
    name: { element: "div" },
    indicator: { element: "span" },
    icon: { element: "svg" },
    text: { element: "span" },
    title: { element: "span" },
    agent: { element: "span" },
    status: { element: "span" },
    duration: { element: "span" },
    bar: { element: "div" },
    span: { element: "span" },
    playhead: { element: "div" },
    line: { element: "span" },
  },
  props: {},
  data: {
    items: {
      type: "list",
      required: true,
      of: {
        ...row,
        children: {
          type: "list",
          of: { ...row, children: { type: "list", of: row, holds: inside } },
          holds: inside,
        },
      },
      holds: "The runs that no other run started, each with what it started in `children`",
    },
    start: { type: "number", holds: "Where the axis starts, in milliseconds" },
    end: { type: "number", holds: "Where the axis ends, in milliseconds" },
  },
  state: {
    time: { type: "number", holds: "The moment the handle is at, in milliseconds" },
    value: { type: "string | null", holds: "The id of the selected row" },
    expanded: { type: "string[]", holds: "The ids of the open branches" },
  },
  actions: {
    seek: {
      summary: "Moves the handle to a moment",
      inputs: { time: { type: "number", required: true, holds: "The moment, in milliseconds" } },
      effect: "change",
    },
    select: {
      summary: "Selects a row, so the person sees it",
      inputs: { value: { type: "string", required: true, holds: "The id of the row" } },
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
    html: `<div class="culmen-run-timeline" style="--culmen-run-timeline-duration:600000"><div class="culmen-run-timeline__header"><div class="culmen-run-timeline__axis" aria-hidden="true">${tick("0s", 0)}${tick("2m", 120_000)}${tick("4m", 240_000)}${tick("6m", 360_000)}${tick("8m", 480_000)}</div><input class="culmen-run-timeline__seek" type="range" aria-label="Moment to show" aria-valuetext="2 minutes 30 seconds into the run" min="0" max="600000" step="any" value="150000"></div><div class="culmen-run-timeline__rows" role="treegrid" aria-label="Run timeline">${lead}${helper}</div><div class="culmen-run-timeline__playhead" aria-hidden="true"><span class="culmen-run-timeline__line" style="--culmen-run-timeline-at:150000"></span></div></div>`,
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-status", "data-level", "data-branch", "data-expanded", "data-selected"],
  cssVars: [
    "--culmen-run-timeline-name-size",
    "--culmen-run-timeline-bar-size",
    "--culmen-run-timeline-thumb-size",
    "--culmen-run-timeline-gap",
  ],
  keyboard: {
    Tab: "focus the handle, then the rows",
    ArrowDown: "focus the next row",
    ArrowUp: "focus the previous row",
    ArrowRight: "open a branch, or move into the cells of a row. On the handle, move later",
    ArrowLeft:
      "move back to the row, close a branch or focus its parent. On the handle, move earlier",
    Home: "focus the first row. On the handle, go to the start",
    End: "focus the last row. On the handle, go to the end",
    Enter: "select the row",
    Space: "select the row",
    Typing: "focus the next row whose title starts with that text",
  },
  a11y: {
    role: "treegrid",
    wcag: [
      "1.3.1",
      "1.4.1",
      "1.4.3",
      "1.4.10",
      "1.4.11",
      "2.1.1",
      "2.4.7",
      "2.5.7",
      "2.5.8",
      "4.1.2",
    ],
  },
  searchWords: ["trace", "waterfall", "tracing"],
  useWhen: [
    "Looking back at what several agents did, and at what the screen showed at a moment",
    "Finding where a run lost time: a long tool call, a wait for a person or a failure",
  ],
  doNotUseWhen: [
    "Which run started which, without the time each one took: use RunTree",
    "The latest events of one run, in words: use ActivityLog",
    "Dated events of a record, such as an order: use Timeline",
  ],
});
