import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Drawer",
  category: "overlays",
  status: "beta",
  summary:
    "Slides a panel in from an edge of the screen for navigation, filters or a secondary task, keeps focus inside it while it is open and returns focus to the trigger when it closes.",
  behavior: [
    "Give it snapPoints, such as 0.5 and 1, and it rests at those heights. Add its handle, so a press or the arrow keys resize it too.",
    "It keeps its content clear of a phone's notch and home bar when the page sets viewport-fit=cover.",
  ],
  parts: {
    root: { element: "div" },
    handle: { element: "button" },
    title: { element: "h2" },
    description: { element: "p" },
    trigger: { element: "button" },
    close: { element: "button" },
  },
  props: {
    side: { type: ["right", "left", "bottom", "top"], default: "right" },
  },
  state: {
    open: { type: "boolean", holds: "Whether the drawer is open" },
  },
  markup: {
    html: '<div class="culmen-drawer" id="drawer" role="dialog" popover="manual" aria-labelledby="drawer-title" aria-describedby="drawer-description"><h2 class="culmen-drawer__title" id="drawer-title"></h2><p class="culmen-drawer__description" id="drawer-description"></p></div>',
    slots: { title: ".culmen-drawer__title", description: ".culmen-drawer__description" },
    attributes: { side: "data-side" },
  },
  dataAttributes: ["data-side", "data-open"],
  cssVars: [
    "--culmen-drawer-size",
    "--culmen-drawer-bg",
    "--culmen-drawer-fg",
    "--culmen-drawer-border",
    "--culmen-drawer-backdrop",
    "--culmen-drawer-shadow",
  ],
  keyboard: {
    "ArrowUp, ArrowDown": "on the handle of a bottom drawer, move to the next height",
    Escape: "close and return focus to the trigger",
    Tab: "move to the next control, wrapping inside the drawer",
    "Shift+Tab": "move to the previous control, wrapping inside the drawer",
  },
  a11y: {
    role: "dialog",
    wcag: ["1.3.1", "1.4.3", "1.4.10", "2.1.1", "2.1.2", "2.4.3", "2.4.7", "4.1.2"],
  },
  useWhen: [
    "Navigation or a sidebar has no room on a narrow screen",
    "The user filters, inspects or edits something while the page stays in view behind",
  ],
  doNotUseWhen: [
    "A short task that needs full attention: use Dialog",
    "Details next to the control that opened them: use Popover",
  ],
});
