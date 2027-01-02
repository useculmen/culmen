import { defineSpec } from "../spec.ts";

const icon = (name: string) =>
  `<svg class="culmen-icon culmen-job-tray__icon" data-size="sm" aria-hidden="true"><use href="#${name}"></use></svg>`;

const button = (part: string, label: string, text: string, look: string) =>
  `<button type="button" class="culmen-button culmen-job-tray__${part}" data-variant="${look}" data-size="sm" aria-label="${label}"><span class="culmen-button__label">${text}</span></button>`;

const dismiss = (label: string) =>
  `<button type="button" class="culmen-button culmen-icon-button culmen-job-tray__dismiss" data-variant="ghost" data-size="sm" aria-label="${label}"><span class="culmen-button__label"><svg class="culmen-icon" data-size="sm" aria-hidden="true"><use href="#close"></use></svg></span></button>`;

export default defineSpec({
  name: "JobTray",
  category: "feedback",
  status: "beta",
  since: "0.7",
  summary:
    "A header button that counts the work an app does in the background, such as an import or an export, and opens a list of it.",
  behavior: [
    "Give it a `list` from `createJobList` in `@culmen/core/engines/jobs`. A job in that list goes on when the page changes or the tray closes. Or give it `jobs` that a server runs, with `onCancel`, `onRetry`, `onDismiss` and `onClear`.",
    "`JobTray.List` shows the same list in the page, without a button.",
    "It never opens by itself. The button counts what runs and what failed, or what is new when neither is the case. Opening the list marks everything that ended as seen.",
    "Work that runs comes first, then what ended, the newest first. A running job can be canceled once: it says that it is canceling until the work has stopped, and work that finishes anyway is shown as done.",
    "Each ending is announced once, also with two trays on one list, and several that come together are one announcement. Progress is never announced. Do not add a toast for the same ending.",
    "While a job with `leaves` set to `lost` runs, the browser asks before the person closes the page.",
    "When a row or its button goes away while it has focus, focus moves to the button that takes its place, then to the next row, then to the title.",
    "A result is a link to a file. An address from `URL.createObjectURL` works too, and is gone after a reload, so it is not kept.",
    "Give `jobs` its own status `paused` and a `description` while the person is offline.",
  ],
  parts: {
    root: { element: "section" },
    trigger: { element: "button" },
    count: { element: "span" },
    header: { element: "div" },
    title: { element: "h2" },
    clear: { element: "button" },
    list: { element: "ul" },
    item: { element: "li" },
    icon: { element: "svg" },
    content: { element: "div" },
    name: { element: "span" },
    description: { element: "span" },
    progress: { element: "div" },
    meta: { element: "span" },
    status: { element: "span" },
    amount: { element: "span" },
    by: { element: "span" },
    time: { element: "time" },
    problem: { element: "span" },
    actions: { element: "div" },
    result: { element: "a" },
    cancel: { element: "button" },
    retry: { element: "button" },
    dismiss: { element: "button" },
    empty: { element: "p" },
  },
  props: {},
  needsApp: true,
  data: {
    jobs: {
      type: "list",
      of: {
        id: { type: "string", required: true, holds: "What tells the job apart" },
        title: {
          type: "string",
          required: true,
          holds: "What the app does, such as Export orders",
        },
        description: { type: "string", holds: "More about it, such as what it waits for" },
        status: {
          type: "option",
          options: ["pending", "running", "paused", "done", "failed", "canceled"],
          required: true,
          holds: "How far the job has got",
        },
        done: { type: "number", holds: "How much is done" },
        total: { type: "number", holds: "How much there is, or nothing while that is unknown" },
        unit: {
          type: "option",
          options: ["rows", "bytes", "items"],
          holds: "What `done` and `total` count",
        },
        startedAt: {
          type: "number",
          required: true,
          holds: "When it started, in milliseconds since 1970",
        },
        endedAt: { type: "number", holds: "When it ended, in milliseconds since 1970" },
        error: { type: "string", holds: "Why it failed, in words for the person" },
        canCancel: { type: "boolean", holds: "Whether the person may cancel it" },
        canRetry: {
          type: "boolean",
          holds: "Whether the person may start it again after it failed",
        },
      },
      holds: "The work that a server does, in place of `list`",
    },
    label: { type: "string", holds: "The heading and the name of the button" },
    empty: { type: "content", holds: "Shown when there is no job" },
  },
  state: {
    open: { type: "boolean", holds: "Whether the list is open" },
  },
  other: {
    list: "The jobs that this app runs, from `createJobList` in `@culmen/core/engines/jobs`",
    onCancel: "Runs with the id of a job in `jobs` when a person cancels it",
    onRetry: "Runs with the id of a failed job in `jobs` when a person presses Try again",
    onDismiss:
      "Runs with the id of an ended job when a person removes it from the list. Jobs in `jobs` have no Dismiss button without it",
    onClear:
      "Runs when a person removes every ended job at once. Jobs in `jobs` have no Clear finished button without it",
    headingLevel: "The heading level of the title; default 2",
    operator: "The operator through which agents read the jobs",
    actionNoun:
      "What the jobs are called in the name of the agent's tool, such as Exports; default Jobs",
  },
  spoken: {
    "A job is done": { says: "jobTray.finished", priority: "next", level: "brief" },
    "A job failed": { says: "jobTray.stopped", priority: "next", level: "brief" },
    "Several jobs end together": { says: "jobTray.ended", priority: "next", level: "brief" },
  },
  markup: {
    html: `<section class="culmen-job-tray" aria-labelledby="title"><div class="culmen-job-tray__header"><h2 class="culmen-heading culmen-job-tray__title" data-size="sm" id="title" tabindex="-1">Background work</h2><button type="button" class="culmen-button culmen-job-tray__clear" data-variant="ghost" data-size="sm"><span class="culmen-button__label">Clear finished</span></button></div><ul class="culmen-job-tray__list" role="list"><li class="culmen-job-tray__item" data-status="running">${icon("loading")}<div class="culmen-job-tray__content"><span class="culmen-job-tray__name">Import customers.csv</span><div class="culmen-progress culmen-job-tray__progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="25" aria-valuetext="300 of 1,200 rows" aria-label="Import customers.csv" data-shape="bar" data-progressing style="--progress-value: 25%;"><div class="culmen-progress__track" data-progressing><div class="culmen-progress__indicator" data-progressing style="inset-inline-start: 0px; width: 25%;"></div></div></div><span class="culmen-job-tray__meta"><span class="culmen-job-tray__amount">300 of 1,200 rows</span></span></div>${button("cancel", "Cancel Import customers.csv", "Cancel", "ghost")}</li><li class="culmen-job-tray__item" data-status="failed">${icon("error")}<div class="culmen-job-tray__content"><span class="culmen-job-tray__name">Export orders</span><span class="culmen-job-tray__meta"><span class="culmen-job-tray__status">Failed</span></span><span class="culmen-job-tray__problem">The server did not answer.</span><div class="culmen-job-tray__actions">${button("retry", "Try again: Export orders", "Try again", "outline")}</div></div>${dismiss("Dismiss Export orders")}</li></ul></section>`,
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-status"],
  cssVars: ["--culmen-job-tray-gap", "--culmen-job-tray-list-size"],
  keyboard: {
    Enter: "open the list, or press the focused button",
    Space: "open the list, or press the focused button",
    Tab: "move through the buttons of each job",
    Escape: "close the list and return focus to the button",
  },
  a11y: {
    role: "region",
    wcag: ["1.3.1", "1.4.1", "1.4.3", "2.1.1", "2.4.3", "2.4.7", "2.5.8", "4.1.2", "4.1.3"],
  },
  searchWords: ["background jobs", "activity center", "download tray", "upload queue"],
  useWhen: [
    "The app starts work that goes on while the person does something else, such as an import, an export or an upload",
    "More than one part of the app starts such work, and each result should be found in one place",
  ],
  doNotUseWhen: [
    "The person waits for one task on this page: use Progress",
    "Showing the runs of an agent: use RunTree or AgentStatus",
    "Listing what people have to do: use Checklist",
    "Telling a person what others did, such as a mention: use NotificationCenter",
    "Saying that something small was done: use Toast",
  ],
});
