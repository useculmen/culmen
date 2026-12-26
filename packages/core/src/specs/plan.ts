import { defineSpec } from "../spec.ts";
import { isCurrentStep, planStepIcons, type PlanStepStatus } from "../plan.ts";

const step = (status: PlanStepStatus, label: string, text: string) =>
  `<li class="culmen-plan__step" data-status="${status}"${isCurrentStep(status) ? ' aria-current="step"' : ""}><svg class="culmen-icon culmen-plan__marker" data-size="sm" aria-hidden="true"><use href="#${planStepIcons[status].name}"></use></svg><span class="culmen-plan__label">${label}</span><span class="culmen-plan__status">${text}</span></li>`;

export default defineSpec({
  name: "Plan",
  category: "agents",
  status: "beta",
  since: "0.2",
  summary:
    "Shows the steps an agent plans to take and how far it has got, so the person can follow along and step in early.",
  behavior: [
    "Each step says its status in text and with an icon: a circle when not started, a spinner while in progress, a clock while it waits for the person, a check when done, an alert when failed, a dashed circle when skipped and a square when canceled. The text is for screen readers, and statusLabels changes it.",
  ],
  parts: {
    root: { element: "section" },
    title: { element: "p" },
    steps: { element: "ol" },
    step: { element: "li" },
    marker: { element: "svg" },
    label: { element: "span" },
    status: { element: "span" },
  },
  props: {
    streaming: { type: "boolean", default: false },
  },
  other: {
    title: "Heading of the plan, which also names it",
    steps: "The steps in order, each with a label and a status",
    statusLabels: "Words for screen readers in place of the default ones, by step status",
  },
  markup: {
    html: `<section class="culmen-plan" aria-labelledby="plan-title"><p class="culmen-plan__title" id="plan-title"></p><ol class="culmen-plan__steps">${step("done", "Read the issue", "Done")}${step("running", "Write the fix", "In progress")}${step("pending", "Run the tests", "Not started")}</ol></section>`,
    slots: { title: ".culmen-plan__title" },
    attributes: { streaming: ["data-streaming", "aria-busy"] },
  },
  dataAttributes: ["data-streaming", "data-status"],
  cssVars: ["--culmen-plan-marker-size", "--culmen-plan-active", "--culmen-plan-done"],
  keyboard: {},
  a11y: { role: "region", wcag: ["1.3.1", "1.4.1", "1.4.11", "2.3.3", "4.1.2"] },
  searchWords: ["todo list", "task list", "agent steps"],
  useWhen: [
    "An agent works through several steps and the person benefits from seeing them ahead of time",
  ],
  doNotUseWhen: [
    "A form split into pages the person moves through: use Stepper",
    "Tasks that a person does to set up an app: use Checklist",
    "A record of what already happened: use ActivityLog",
  ],
});
