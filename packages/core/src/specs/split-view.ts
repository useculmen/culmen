import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "SplitView",
  category: "layout",
  status: "beta",
  summary:
    "A list pane beside a detail pane. When its container is narrow it shows one pane at a time: the detail when a record is open, the list otherwise.",
  behavior: [
    "It shows one pane at a time when it is 40rem wide or less, measured on the SplitView itself and not on the screen. --culmen-split-view-list-size sets the width of the list next to the detail.",
    "Put a button that goes back to the list in the detail, because a narrow SplitView hides the list while a record is open.",
  ],
  parts: {
    root: { element: "div" },
    list: { element: "div" },
    detail: { element: "div" },
  },
  props: {
    open: { type: "boolean", default: false },
  },
  markup: {
    html: '<div class="culmen-split-view"><div class="culmen-split-view__list">Conversations</div><div class="culmen-split-view__detail">Launch date for the retry fix</div></div>',
    slots: {},
    attributes: { open: "data-open" },
  },
  dataAttributes: ["data-open"],
  cssVars: ["--culmen-split-view-list-size", "--culmen-split-view-border"],
  keyboard: {},
  a11y: { role: "none", wcag: ["1.3.2", "1.4.10", "2.4.3"] },
  useWhen: [
    "A list of records beside the record that is open, such as an inbox, an issue list or a list of runs",
    "A screen that must still work in a narrow container or on a phone, where the list and the detail take turns",
  ],
  doNotUseWhen: [
    "Panes the person resizes by dragging: use Resizable",
    "The navigation of an app beside its content: use Sidebar",
    "A detail that covers the page for a short task: use Drawer or Dialog",
  ],
});
