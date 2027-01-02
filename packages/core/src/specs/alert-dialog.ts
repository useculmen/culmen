import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "AlertDialog",
  category: "overlays",
  status: "beta",
  since: "0.1",
  summary:
    "Interrupts the user with a consequential question, such as confirming a destructive step, and waits for an answer. It does not close when the page behind it is pressed.",
  behavior: [
    "When the page sets viewport-fit=cover, it keeps clear of a phone's notch and home bar.",
    "Trigger and Close are buttons and take variant, danger and size as Button does. Every Close closes the dialog, so give each answer its own Close and do the work in its onClick.",
    "Put anything longer than the description, such as a list of what is affected, in a body before the actions. The body scrolls when it is too tall, and the question and its answers stay in place. On a screen under 30rem tall the whole dialog scrolls instead.",
    "Without a script, its button works in browsers released since December 2025.",
  ],
  parts: {
    root: { element: "div" },
    title: { element: "h2" },
    description: { element: "p" },
    body: { element: "div" },
    actions: { element: "div" },
    trigger: { element: "button" },
    close: { element: "button" },
  },
  props: {},
  state: {
    open: { type: "boolean", holds: "Whether the dialog is open" },
  },
  markup: {
    html: '<div class="culmen-alert-dialog" id="alert-dialog" role="alertdialog" popover="manual" aria-labelledby="alert-dialog-title" aria-describedby="alert-dialog-description"><h2 class="culmen-alert-dialog__title" id="alert-dialog-title"></h2><p class="culmen-alert-dialog__description" id="alert-dialog-description"></p><div class="culmen-alert-dialog__actions"></div></div>',
    withoutScript:
      '<button class="culmen-button" type="button" command="show-modal" commandfor="delete"><span class="culmen-button__label">Delete project</span></button><dialog class="culmen-alert-dialog" id="delete" role="alertdialog" aria-labelledby="delete-title" aria-describedby="delete-description"><h2 class="culmen-alert-dialog__title" id="delete-title">Delete this project?</h2><p class="culmen-alert-dialog__description" id="delete-description">Its files are deleted too.</p><div class="culmen-alert-dialog__actions"><button class="culmen-button" type="button" data-variant="outline" command="close" commandfor="delete"><span class="culmen-button__label">Cancel</span></button><button class="culmen-button" type="submit" form="delete-project" data-danger><span class="culmen-button__label">Delete</span></button></div></dialog><form id="delete-project" method="post"></form>',
    slots: {
      title: ".culmen-alert-dialog__title",
      description: ".culmen-alert-dialog__description",
    },
    attributes: {},
  },
  dataAttributes: ["data-open"],
  cssVars: [
    "--culmen-alert-dialog-width",
    "--culmen-alert-dialog-bg",
    "--culmen-alert-dialog-fg",
    "--culmen-alert-dialog-border",
    "--culmen-alert-dialog-backdrop",
    "--culmen-alert-dialog-shadow",
  ],
  keyboard: {
    Escape: "answer with the cancel action and return focus to the trigger",
    Tab: "move to the next answer, wrapping inside the alert dialog",
    "Shift+Tab": "move to the previous answer, wrapping inside the alert dialog",
  },
  a11y: {
    role: "alertdialog",
    wcag: ["1.3.1", "1.4.3", "2.1.1", "2.1.2", "2.4.3", "2.4.7", "4.1.2"],
  },
  searchWords: ["popconfirm", "confirm", "confirm delete", "confirmation", "are you sure"],
  useWhen: [
    "The user is about to take a destructive or irreversible step, such as deleting a project",
    "The page cannot continue until the user answers, such as leaving with unsaved changes",
  ],
  doNotUseWhen: [
    "The step can be undone: do it and offer undo in a Toast",
    "The user completes a task such as editing a record: use Dialog",
    "Reporting a problem that needs no answer: use Alert",
  ],
});
