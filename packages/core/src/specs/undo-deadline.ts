import { defineSpec } from "../spec.ts";
import { undoStatuses } from "../undo-deadline.ts";

export default defineSpec({
  name: "UndoDeadline",
  category: "agents",
  status: "beta",
  summary:
    "Says whether an action can still be undone and until when, with a button that undoes it. After the deadline it says since when it is too late.",
  behavior: [
    "The app undoes the action and sets `status`. Check the deadline again on the server, because a press can arrive late. If it does, set `failed` with a `detail` that says why.",
    "`until` is a time in milliseconds. More than an hour ahead it shows as a clock time, then the minutes count down, and in the last minute the seconds. Pass `now` with the time of the server, so a wrong clock on the device does not matter. Know the difference between the clocks before the component first shows.",
    "`detail` adds a sentence, such as what ends the time or why the action cannot be undone.",
    "After a failure the button stays until the deadline, so the person can try again.",
    "Give `onExtend` when the app chose the time limit itself and could allow more. WCAG 2.2.1 asks for that unless the limit is essential or longer than 20 hours. It shows a button for more time, and the last minute is then announced once.",
    "The countdown itself is not announced. Its text describes the button, so it is read when the button gets focus. A deadline that passes while a button has focus is announced.",
    "A button that has focus when the time ends or the action is undone stays until the focus leaves, and does nothing.",
    "Give the root an `aria-label` or `aria-labelledby` with the name of the action when a page shows more than one. ActivityLog does this for the `undo` of an entry.",
    "Agents that operate the page do not see it, so an agent cannot undo or extend anything here.",
    "Without scripts, set `data-status` and `data-time` and write the text yourself. The stylesheet hides the buttons when nothing can be undone.",
  ],
  parts: {
    root: { element: "div" },
    undo: { element: "button" },
    extend: { element: "button" },
    line: { element: "p" },
    time: { element: "span" },
    detail: { element: "span" },
  },
  props: {
    status: { type: undoStatuses, default: "idle" },
  },
  needsApp: true,
  data: {
    until: { type: "number", holds: "When the time to undo ends, in milliseconds" },
    detail: {
      type: "string",
      holds: "A sentence on what ends the time, or why undo is impossible",
    },
    label: { type: "string", holds: "The text of the button, in place of Undo" },
  },
  spoken: {
    "The action is being undone, is undone or could not be undone": {
      says: { holds: "The whole line" },
      priority: "next",
      level: "quiet",
    },
    "The deadline passes while a button has focus": {
      says: { holds: "The whole line" },
      priority: "next",
      level: "quiet",
    },
    "The last minute starts and more time can be had": {
      says: { holds: "The whole line" },
      priority: "next",
      level: "quiet",
    },
  },
  markup: {
    html: '<div class="culmen-undo-deadline" role="group" data-time="open"><button class="culmen-button culmen-undo-deadline__undo" data-variant="outline" data-size="sm" type="button" aria-describedby="undo-line"><span class="culmen-button__label">Undo</span></button><p class="culmen-undo-deadline__line" id="undo-line" role="status"><span class="culmen-undo-deadline__time"></span> · <span class="culmen-undo-deadline__detail"></span></p></div>',
    slots: { time: ".culmen-undo-deadline__time", detail: ".culmen-undo-deadline__detail" },
    attributes: { status: "data-status" },
  },
  dataAttributes: ["data-status", "data-time"],
  cssVars: ["--culmen-undo-deadline-gap", "--culmen-undo-deadline-time"],
  keyboard: { Enter: "press the focused button", Space: "press the focused button" },
  a11y: {
    role: "group",
    wcag: ["1.3.1", "1.4.1", "1.4.3", "2.1.1", "2.2.1", "2.4.3", "2.5.8", "4.1.2", "4.1.3"],
  },
  useWhen: [
    "An agent did something that can be undone for a limited time, such as a refund or an email that waits before it is sent",
    "A record of actions should say which of them are final",
  ],
  doNotUseWhen: [
    "Offering to undo what the person just did: use Toast with undoAction",
    "Taking many changes back to an earlier point: use Checkpoint",
    "Asking before the action runs: use ApprovalRequest, whose undoLabel can say how long undo lasts",
    "Reversing the action takes a new one, such as a second charge: use a Button that names it",
  ],
});
