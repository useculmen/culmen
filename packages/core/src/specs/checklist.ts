import { checklistStatuses, checklistTaskLook, type ChecklistTaskState } from "../checklist.ts";
import { checklistMessages } from "../messages/checklist.ts";
import { defineSpec } from "../spec.ts";

const task = (
  { status, optional, disabled }: Omit<ChecklistTaskState, "id">,
  label: string,
  { isNext = false, description = "" } = {},
) => {
  const { icon, text } = checklistTaskLook({ status, disabled });
  return `<li class="culmen-checklist__task" data-status="${status}"${isNext ? ' data-next=""' : ""}${disabled ? ' data-disabled=""' : ""}><svg class="culmen-icon culmen-checklist__marker" data-size="md" aria-hidden="true"><use href="#${icon.name}"></use></svg><div class="culmen-checklist__content"><div class="culmen-checklist__text"><span class="culmen-checklist__label">${label}</span><span class="culmen-checklist__status">${checklistMessages[text]}</span>${optional ? `<span class="culmen-checklist__optional">${checklistMessages["checklist.optional"]}</span>` : ""}${description && `<div class="culmen-checklist__task-description">${description}</div>`}</div></div></li>`;
};

export default defineSpec({
  name: "Checklist",
  category: "feedback",
  status: "beta",
  since: "0.7",
  summary:
    "The few tasks that set a person up in an app, such as inviting a team, with how many are done and a way to start each one.",
  behavior: [
    "The app says which tasks are done. The checklist never ticks a task itself.",
    "The count and the bar leave optional tasks out, and do not show when every task is optional. checklistProgress from @culmen/core gives the same count for a button that opens the checklist.",
    "The first task that is not done, not optional and not disabled is the next one, and its label is bold.",
    "A disabled task cannot be done yet. It shows a lock, and its description should say why.",
    "children is a function that draws the one or two small buttons that start a task, for example by opening a page or a Tour. They sit in a group named by the label of the task, so a short text such as Start is enough. It can draw nothing for a task that is done. An app that removes the button a person just pressed moves the focus.",
    "Nothing happens by itself once every task is done. The app can show an Empty in its place.",
    "onClose adds a close button. The app removes the checklist when it is called, remembers that, and moves focus if something else should have it.",
  ],
  parts: {
    root: { element: "section" },
    header: { element: "div" },
    title: { element: "h3" },
    description: { element: "div" },
    count: { element: "div" },
    bar: { element: "div" },
    tasks: { element: "ol" },
    task: { element: "li" },
    marker: { element: "svg" },
    content: { element: "div" },
    text: { element: "div" },
    label: { element: "span" },
    status: { element: "span" },
    optional: { element: "span" },
    taskDescription: { element: "div" },
    actions: { element: "div" },
    close: { element: "button" },
  },
  props: {},
  data: {
    title: { type: "content", required: true, holds: "What the tasks lead to" },
    description: { type: "content", holds: "Why they are worth doing" },
    tasks: {
      type: "list",
      required: true,
      of: {
        id: { type: "string", required: true, holds: "A name for the task that stays the same" },
        label: { type: "content", required: true, holds: "What the person does" },
        description: { type: "content", holds: "What it gives them, or why it has to wait" },
        status: {
          type: "option",
          options: checklistStatuses,
          required: true,
          holds: "Whether the task is done",
        },
        optional: { type: "boolean", holds: "Whether the count leaves the task out" },
        disabled: { type: "boolean", holds: "Whether the task cannot be done yet" },
      },
      holds: "The tasks in order, three to seven of them",
    },
  },
  other: {
    headingLevel: "The heading level of the title; default 3",
    onClose:
      "Runs when the close button is pressed; adds the button, and the app removes the checklist",
    closeLabel: 'The name of the close button; default "Dismiss"',
  },
  spoken: {
    "The number of tasks done changes": {
      says: "checklist.count",
      priority: "next",
      level: "quiet",
    },
  },
  markup: {
    html: `<section class="culmen-checklist" aria-labelledby="checklist-title"><div class="culmen-checklist__header"><h3 class="culmen-checklist__title" id="checklist-title">Get started</h3><div class="culmen-checklist__description">Set up your workspace.</div></div><div class="culmen-checklist__count" aria-live="polite">1 of 3 done</div><div class="culmen-progress culmen-checklist__bar" aria-hidden="true"><div class="culmen-progress__track"><div class="culmen-progress__indicator" style="inline-size: 33%;"></div></div></div><ol class="culmen-checklist__tasks">${task({ status: "done" }, "Create a project")}${task({ status: "pending" }, "Invite your team", { isNext: true, description: "Work on issues together." })}${task({ status: "pending", disabled: true }, "Connect billing", { description: "Ask an owner to do this." })}${task({ status: "pending", optional: true }, "Pick a theme")}</ol></section>`,
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-status", "data-next", "data-disabled", "data-complete"],
  cssVars: ["--culmen-checklist-gap", "--culmen-checklist-marker-size", "--culmen-checklist-done"],
  keyboard: { Tab: "move through the actions of each task, then to the close button" },
  a11y: {
    role: "region",
    wcag: [
      "1.3.1",
      "1.4.1",
      "1.4.3",
      "1.4.10",
      "1.4.11",
      "2.1.1",
      "2.4.3",
      "2.4.6",
      "2.5.8",
      "4.1.2",
      "4.1.3",
    ],
  },
  searchWords: ["onboarding checklist", "setup steps", "getting started", "tasks"],
  useWhen: [
    "A new person or team has three to seven things to set up, each done somewhere else in the app",
    "Showing how complete a profile or a workspace is, with a way to finish each open point",
  ],
  doNotUseWhen: [
    "Options that the person ticks: use CheckboxGroup",
    "Pages of one form in a fixed order: use Stepper",
    "The steps of an agent: use Plan",
    "Pointing out the parts of one screen: use Tour",
    "Only one thing to do: use Empty or Alert with a button",
  ],
});
