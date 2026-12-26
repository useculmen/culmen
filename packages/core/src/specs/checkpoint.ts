import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Checkpoint",
  category: "agents",
  status: "beta",
  since: "0.3",
  summary:
    "Marks a point in a conversation where the work was saved, with a button that takes the work back to that point.",
  behavior: [
    "The restore button shows when the pointer or the focus is on the checkpoint. On a touch screen it always shows.",
  ],
  parts: {
    root: { element: "div" },
    label: { element: "span" },
    time: { element: "span" },
    restore: { element: "button" },
  },
  props: {
    disabled: { type: "boolean", default: false },
  },
  other: {
    label: "What this point is, which also goes into the accessible name of the restore button",
    time: "When the point was saved, shown as given",
    restoreLabel: "Text of the restore button, Restore by default",
    onRestore: "Runs when the person presses the restore button; the app takes the work back",
  },
  markup: {
    html: '<div class="culmen-checkpoint" role="group" aria-labelledby="checkpoint-label"><span class="culmen-checkpoint__label" id="checkpoint-label"></span><span class="culmen-checkpoint__time"></span><button class="culmen-button culmen-checkpoint__restore" id="checkpoint-restore" data-variant="ghost" data-size="sm" type="button" aria-labelledby="checkpoint-restore checkpoint-label"><span class="culmen-button__label">Restore</span></button></div>',
    slots: { label: ".culmen-checkpoint__label", time: ".culmen-checkpoint__time" },
    attributes: { disabled: { on: ".culmen-checkpoint__restore", name: "disabled" } },
  },
  dataAttributes: [],
  cssVars: ["--culmen-checkpoint-rule", "--culmen-checkpoint-marker"],
  keyboard: { Enter: "restore", Space: "restore" },
  a11y: { role: "group", wcag: ["1.3.1", "2.1.1", "2.4.6", "2.5.3", "4.1.2"] },
  searchWords: ["restore point", "rollback", "rewind"],
  useWhen: [
    "An agent changes files or data and the person can roll the work back to an earlier point in the conversation",
  ],
  doNotUseWhen: [
    "Dividing content with no action: use Separator",
    "Asking before an action runs: use ApprovalRequest",
  ],
});
