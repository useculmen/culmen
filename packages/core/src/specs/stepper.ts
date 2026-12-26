import { defineSpec } from "../spec.ts";

const step = (state: string, label: string) =>
  `<li class="culmen-stepper__step" data-state="${state}"${state === "current" ? ' aria-current="step"' : ""}><span class="culmen-stepper__marker" aria-hidden="true"></span><span class="culmen-stepper__label">${label}</span>${state === "complete" ? '<span class="culmen-stepper__state">Completed</span>' : ""}</li>`;

export default defineSpec({
  name: "Stepper",
  category: "navigation",
  status: "beta",
  since: "0.3",
  summary:
    "Shows the steps of a task split over several pages, such as a checkout or a sign-up, and which step the user is on. Steps before the current one are marked complete.",
  behavior: [
    "With onCurrentChange, the steps before the current one become buttons that go back, and focus stays on the step that was pressed. Set reachable on a step to open or shut it instead.",
    "An invalid step shows a mark and says that it needs attention, wherever the person is.",
  ],
  parts: {
    root: { element: "nav" },
    list: { element: "ol" },
    step: { element: "li" },
    marker: { element: "span" },
    label: { element: "span" },
    state: { element: "span" },
    description: { element: "span" },
  },
  props: {
    orientation: { type: ["horizontal", "vertical"], default: "horizontal" },
  },
  data: {
    steps: {
      type: "list",
      required: true,
      of: {
        label: { type: "string", required: true, holds: "The name of the step" },
        description: { type: "string", holds: "A few words under the name" },
        invalid: { type: "boolean", holds: "Whether something in the step needs attention" },
      },
      holds: "The steps in order",
    },
    current: {
      type: "number",
      required: true,
      holds: "The place of the step the person is on, 0 for the first",
    },
  },
  other: {
    onCurrentChange:
      "Runs with the index of the step that a person goes back to; makes the earlier steps buttons",
    completedLabel: 'The words that mark a completed step; default "Completed"',
  },
  markup: {
    html: `<nav class="culmen-stepper" aria-label="Progress"><ol class="culmen-stepper__list">${step("complete", "Cart")}${step("current", "Delivery")}${step("upcoming", "Payment")}${step("upcoming", "Review")}</ol></nav>`,
    slots: {},
    attributes: { orientation: "data-orientation" },
  },
  dataAttributes: ["data-orientation", "data-state", "data-invalid"],
  cssVars: [
    "--culmen-stepper-marker-size",
    "--culmen-stepper-current",
    "--culmen-stepper-complete",
    "--culmen-stepper-line",
  ],
  keyboard: {
    Tab: "move between the steps that can be opened",
    Enter: "open the focused step",
  },
  a11y: { role: "navigation", wcag: ["1.3.1", "1.4.1", "1.4.3", "1.4.11", "2.4.8", "4.1.2"] },
  searchWords: ["wizard", "multi step form", "steps", "checkout steps"],
  useWhen: [
    "A form or task is split into a few ordered pages and the user should see where they are",
  ],
  doNotUseWhen: [
    "Steps an agent works through by itself: use Plan",
    "Tasks a person does in any order, each somewhere else in the app: use Checklist",
    "How much of one task is done: use Progress",
    "Moving between pages of results: use Pagination",
  ],
});
