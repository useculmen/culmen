import { defineSpec } from "../spec.ts";

const entry = (tone: string, title: string, description: string, time: string) =>
  `<li class="culmen-activity-log__entry" data-tone="${tone}"><span class="culmen-activity-log__marker" aria-hidden="true"></span><span class="culmen-activity-log__title">${title}</span><span class="culmen-activity-log__time">${time}<span class="culmen-activity-log__gap">,\u00a0</span></span><span class="culmen-activity-log__description">${description}</span></li>`;

export default defineSpec({
  name: "ActivityLog",
  category: "data-display",
  status: "beta",
  since: "0.3",
  summary:
    "Lists what an agent has done, oldest first, and announces each new entry as it is added.",
  behavior: [
    "Give an entry `undo` to say whether it can still be undone and until when. It shows an UndoDeadline, and `onUndo` gets the entry. `onExtend` offers more time, and `now` gives the time of the server.",
    "Give each entry with `undo` an `id`. The row then stays, with its focus, when the entry changes, and the change is not announced as a new entry.",
  ],
  parts: {
    root: { element: "div" },
    entries: { element: "ol" },
    entry: { element: "li" },
    marker: { element: "span" },
    title: { element: "span" },
    time: { element: "span" },
    gap: { element: "span" },
    description: { element: "span" },
    undo: { element: "div" },
  },
  props: {},
  other: {
    entries: "What happened, oldest first; entries added at the end are read to screen readers",
    now: "Returns the current time in milliseconds, against which undo deadlines count; default Date.now",
    onUndo:
      "Runs with the entry when its Undo button is pressed; the app undoes it and sets the status in the entry's undo",
    onExtend:
      "Runs with the entry when a person asks for more time to undo; adds that button to entries with undo",
  },
  spoken: {
    "An entry joins": {
      says: { holds: "Its title and description. A newer entry replaces one that waits" },
      priority: "whenever",
      level: "brief",
    },
    "An entry with the tone `danger` joins": {
      says: { holds: "Its title and description" },
      priority: "next",
      level: "brief",
    },
  },
  markup: {
    html: `<div class="culmen-activity-log" role="log"><ol class="culmen-activity-log__entries">${entry("neutral", "Read the failing test", "upload.test.ts", "10:41")}${entry("success", "Fixed the retry loop", "2 files changed", "10:43")}${entry("danger", "Test run failed", "3 of 128 tests failed", "10:44")}</ol></div>`,
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-tone"],
  cssVars: ["--culmen-activity-log-marker-size", "--culmen-activity-log-rail"],
  keyboard: {},
  a11y: { role: "log", wcag: ["1.3.1", "1.3.2", "1.4.1", "1.4.11", "4.1.3"] },
  searchWords: ["audit log", "history", "event log", "activity feed"],
  useWhen: [
    "The person wants a record of what an agent already did, such as files read, commands run and errors met",
  ],
  doNotUseWhen: [
    "Showing which fields of a record changed, from what to what: use ChangeHistory",
    "Showing steps that are still ahead: use Plan",
    "Showing the input and output of one tool call: use ToolCall",
    "Showing a short message that goes away: use Toast",
  ],
});
