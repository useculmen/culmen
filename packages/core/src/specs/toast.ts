import { defineSpec } from "../spec.ts";
import { toastIcons } from "../toast.ts";

export default defineSpec({
  name: "Toast",
  category: "overlays",
  status: "beta",
  since: "0.1",
  summary:
    "Tells the user that something happened, such as a saved change, in a short notice that is announced without taking focus and goes away on its own.",
  behavior: [
    "A decorative icon leads each toast: info for default and info, success, warning, error, and a spinner while loading.",
    "Toasts at the bottom of the screen move above the footer of an open Drawer, so they never cover its buttons.",
    "Set `--culmen-toast-inset` on the region to keep toasts clear of something else at the bottom of the screen, such as a prompt box on a phone. It takes a length, or `anchor-size(--name block)` to follow the height of an element with that `anchor-name`.",
    "Scripted bindings keep error toasts and toasts with an action until they are dismissed, unless given a duration.",
    "Scripted bindings run the newest action made with undoAction when the person presses the undo keys outside a text field.",
    "Scripted bindings stack newer toasts in front of older ones and expand the stack into a list while the pointer or keyboard focus is in it or when expanded is set. Without them the toasts show as a list.",
    "Scripted bindings mark the newest toast with data-front and the expanded region with data-expanded. They give each toast --toast-index, --toast-offset and --toast-height, and the region --toast-count, --toast-front-height and --toast-stack-height.",
  ],
  exports: ["Toaster", "toast"],
  parts: {
    root: { element: "section" },
    toast: { element: "li" },
    icon: { element: "svg" },
    content: { element: "div" },
    title: { element: "div" },
    description: { element: "div" },
    action: { element: "button" },
    close: { element: "button" },
  },
  props: {
    side: { type: ["bottom", "top"], default: "bottom" },
    align: { type: ["end", "start", "center"], default: "end" },
    type: { type: ["default", "success", "error", "warning", "info"], default: "default" },
    expanded: { type: "boolean", default: false },
  },
  other: {
    closeLabel: 'The name of the close button of each toast; default "Dismiss"',
  },
  spoken: {
    "A toast shows or changes": {
      says: { holds: "Its title and description" },
      priority: "next",
      level: "brief",
    },
    "An error toast shows": {
      says: { holds: "Its title and description" },
      priority: "now",
      level: "brief",
    },
  },
  markup: {
    html: `<section class="culmen-toast-region" role="region" aria-label="Notices" popover="manual"><ol><li class="culmen-toast" tabindex="0" aria-labelledby="toast-title" aria-describedby="toast-description"><svg class="culmen-icon culmen-toast__icon" data-size="md" aria-hidden="true"><use href="#${toastIcons.default.name}"></use></svg><div class="culmen-toast__content"><div class="culmen-toast__title" id="toast-title"></div><div class="culmen-toast__description" id="toast-description"></div></div></li></ol></section>`,
    slots: { title: ".culmen-toast__title", description: ".culmen-toast__description" },
    attributes: {
      side: "data-side",
      align: "data-align",
      type: { on: ".culmen-toast", name: "data-type" },
      expanded: "data-expanded",
    },
  },
  dataAttributes: ["data-side", "data-align"],
  cssVars: [
    "--culmen-toast-width",
    "--culmen-toast-inset",
    "--culmen-toast-bg",
    "--culmen-toast-fg",
    "--culmen-toast-border",
    "--culmen-toast-shadow",
  ],
  keyboard: {
    F6: "move focus to the newest toast, and back to where it came from",
    Tab: "move through the toasts and their buttons",
    "Ctrl+Z / Cmd+Z": "run the latest undo, unless a text field has focus",
    Escape: "dismiss the focused toast",
  },
  a11y: { role: "region", wcag: ["1.3.1", "1.4.3", "2.1.1", "2.2.1", "2.4.3", "4.1.2", "4.1.3"] },
  searchWords: ["success message", "snackbar", "flash message", "success notification"],
  useWhen: ["Confirming that an action finished, such as a sent message, with an optional Undo"],
  doNotUseWhen: [
    "The user must respond before continuing: use AlertDialog",
    "The message belongs to a section of the page, such as a form error: use Alert",
    "The person may be elsewhere and has to find it later: use NotificationCenter",
  ],
});
