import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Resizable",
  category: "layout",
  status: "beta",
  since: "0.2",
  summary:
    "Panels in a row or column whose sizes the person changes by dragging or moving the handles between them, with collapsible panels and saved layouts.",
  parts: {
    root: { element: "div" },
    panel: { element: "div" },
    handle: { element: "div" },
  },
  props: {
    orientation: { type: ["horizontal", "vertical"], default: "horizontal" },
  },
  state: {
    layout: { type: "number[]", holds: "The size of each panel as a percentage" },
  },
  markup: {
    html: '<div class="culmen-resizable"><div class="culmen-resizable__panel" id="files" style="flex-basis: 30%">Files</div><div class="culmen-resizable__handle" role="separator" aria-label="Resize" tabindex="0" aria-controls="files" aria-valuenow="30" aria-valuemin="20" aria-valuemax="100"></div><div class="culmen-resizable__panel" id="code" style="flex-basis: 70%">Code</div></div>',
    slots: {},
    attributes: { orientation: "data-orientation" },
  },
  dataAttributes: ["data-orientation", "data-collapsed", "data-dragging"],
  cssVars: ["--culmen-resizable-handle-line", "--culmen-resizable-handle-grip"],
  keyboard: {
    ArrowLeft: "shrink the panel before a vertical handle",
    ArrowRight: "grow the panel before a vertical handle",
    ArrowUp: "shrink the panel before a horizontal handle",
    ArrowDown: "grow the panel before a horizontal handle",
    "Shift+Arrow": "move by the large step",
    Home: "shrink the panel before the handle to its minimum",
    End: "grow the panel before the handle to its maximum",
    Enter: "collapse or expand a collapsible panel",
  },
  a11y: { role: "separator", wcag: ["1.3.1", "1.4.11", "2.1.1", "2.4.7", "2.5.8", "4.1.2"] },
  searchWords: ["split pane", "splitter", "resizable panels"],
  useWhen: [
    "Side-by-side or stacked work areas whose sizes depend on the task, such as a file tree beside an editor",
  ],
  doNotUseWhen: [
    "The app's main navigation: use Sidebar, which collapses on its own",
    "Content that should reflow to the viewport: use a responsive layout",
  ],
});
