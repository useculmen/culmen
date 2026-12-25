import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Dialog",
  category: "overlays",
  status: "beta",
  since: "0.1",
  summary:
    "Opens a focused task above the page, keeps focus inside it while it is open and returns focus to the trigger when it closes.",
  behavior: [
    "Put the content in a body between the title and the actions. The body scrolls when it is too tall, and the title, close button and actions stay in place. On a screen under 30rem tall the whole dialog scrolls instead.",
    "A close button sits in the top corner and comes last in the tab order, so focus starts on the content.",
    "A press outside closes it, until someone changes a field in it. Then only Escape, a close button or the app closes it. closeOnOutsidePress overrides this, and onDismissAttempt reports a refused press.",
    "To open it from somewhere else, such as a menu or a table row, leave the trigger out and pass Root open and onOpenChange.",
  ],
  parts: {
    root: { element: "div" },
    title: { element: "h2" },
    description: { element: "p" },
    body: { element: "div" },
    actions: { element: "div" },
    trigger: { element: "button" },
    close: { element: "button" },
    dismiss: { element: "button" },
  },
  props: {
    size: { type: ["sm", "md", "lg"], default: "md" },
  },
  state: {
    open: { type: "boolean", holds: "Whether the dialog is open" },
  },
  other: {
    closeLabel: 'The name of the close button; default "Close"',
  },
  markup: {
    html: '<div class="culmen-dialog" id="dialog" role="dialog" popover="manual" aria-labelledby="dialog-title" aria-describedby="dialog-description"><h2 class="culmen-dialog__title" id="dialog-title"></h2><p class="culmen-dialog__description" id="dialog-description"></p><div class="culmen-dialog__body"></div><div class="culmen-dialog__actions"></div><button class="culmen-button culmen-icon-button culmen-dialog__dismiss" type="button" data-variant="ghost" data-size="sm" aria-label="Close"><span class="culmen-button__label"><svg class="culmen-icon" data-size="sm" aria-hidden="true"><use href="#close"></use></svg></span></button></div>',
    slots: { title: ".culmen-dialog__title", description: ".culmen-dialog__description" },
    attributes: { size: "data-size" },
  },
  dataAttributes: ["data-size", "data-open"],
  cssVars: [
    "--culmen-dialog-width",
    "--culmen-dialog-bg",
    "--culmen-dialog-fg",
    "--culmen-dialog-border",
    "--culmen-dialog-backdrop",
    "--culmen-dialog-shadow",
  ],
  keyboard: {
    Escape: "close and return focus to the trigger",
    Tab: "move to the next control, wrapping inside the dialog",
    "Shift+Tab": "move to the previous control, wrapping inside the dialog",
  },
  a11y: { role: "dialog", wcag: ["1.3.1", "1.4.3", "2.1.1", "2.1.2", "2.4.3", "2.4.7", "4.1.2"] },
  searchWords: ["modal", "popup", "lightbox"],
  useWhen: [
    "The user completes a short task that needs their full attention, such as editing a record or sharing a link",
  ],
  doNotUseWhen: [
    "Asking the user to confirm a destructive action: use AlertDialog",
    "Showing details next to the control that opened them: use Popover",
    "Reporting the result of an action: use Toast",
  ],
});
