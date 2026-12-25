import { defineSpec } from "../spec.ts";
import { planReviewStatuses } from "../plan-review.ts";

const button = (part: string, variant: string, label: string, attributes = "") =>
  `<button class="culmen-button culmen-plan-review__${part}" data-variant="${variant}" data-size="sm" type="button"${attributes}><span class="culmen-button__label">${label}</span></button>`;

const threads = (comment = "") =>
  `<div class="culmen-annotations__threads" tabindex="-1">${comment && `<ol class="culmen-annotations__list">${comment}</ol>`}</div>`;

const comment = (author: string, body: string, agent = "") =>
  `<li class="culmen-annotations__item" tabindex="-1"><div class="culmen-annotations__meta"><span class="culmen-annotations__author">${author}</span>${agent}</div><p class="culmen-annotations__body">${body}</p><button class="culmen-button culmen-annotations__settle" data-variant="outline" data-size="sm" type="button" aria-label="Resolve the comment by ${author}"><span class="culmen-button__label">Resolve</span></button></li>`;

const byAgent =
  '<span class="culmen-annotations__agent"><svg class="culmen-icon culmen-annotations__agent-icon" data-size="sm" aria-hidden="true"><use href="#agent"></use></svg>Agent</span>';

const step = (place: string, label: string, change = "", before = "", comments = "") =>
  `<li class="culmen-plan-review__step"${change && ` data-changes="${change.toLowerCase()}"`}><div class="culmen-plan-review__row"><span class="culmen-plan-review__place">${place}</span>${place ? `<span class="culmen-plan-review__label">${label}</span>${button("comment", "ghost", "Comment", ` aria-label="Comment on step ${place}: ${label}"`)}` : `<del class="culmen-plan-review__label">${label}</del>`}</div>${change && `<p class="culmen-plan-review__changes">${change}</p>`}${before && `<p class="culmen-plan-review__before">Before: ${before}</p>`}${threads(comments)}</li>`;

const steps = [
  step("1", "Back up the table"),
  step(
    "2",
    "Fill the column in batches",
    "Reworded",
    "Fill the column",
    comment("Maya", "Can this run at night?"),
  ),
  step("", "Tell the team by email", "Removed"),
  step("3", "Compare the row counts", "Added"),
];

export default defineSpec({
  name: "PlanReview",
  category: "agents",
  status: "beta",
  since: "0.4",
  summary:
    "Lets a person review the plan an agent proposes before it runs: see what changed since the last version, comment on any step, then approve it, ask for changes or reject it.",
  behavior: [
    "The comment button of a step shows when the pointer or the focus is on that step. On a touch screen it always shows. The one for the whole plan always shows.",
    "Give every version in `versions`. The one the person sees stays when a newer one arrives: a notice says so and offers to show it, and what they write stays where it is. Until they press it, no answer that approves can be given.",
    "Steps are compared by `id` with the last version the person saw: `seen` at first, then the version they moved on from. A step is moved only when it changed its order, not when others were added or removed around it.",
    "`onAnswer` gets the version on screen, the decision, the note, the option when the request has `options`, and with a request for changes the ids of the open comments that are saved. The answer can be refused, and the view follows `status` and `decision` only.",
    "A request for changes needs a note or an open comment. A note goes with any answer.",
    "A person can always reject. When `options` has no answer that denies, Reject is added without an option.",
    "Set `status` to sending while the answer is on its way. The buttons then ignore a press and keep focus. The note stays until `status` is answered.",
    "Set `status` to failed when the answer did not arrive, with `decision`, so the person reads what they answered. With `onRetry` they can send the same answer again. Without it they answer again.",
    "Comments work as in Annotations. One on a step that is gone moves to the whole plan and shows its `quote`. `onAdd` gets the version the person was looking at when they started to write.",
    "`planReviewRow` from `@culmen/core/engines/runs` turns the state of the run log into these props. It gives withdrawn when the plan changed after the agent asked.",
  ],
  parts: {
    root: { element: "section" },
    header: { element: "div" },
    title: { element: "p" },
    version: { element: "span" },
    status: { element: "p" },
    retry: { element: "button" },
    newer: { element: "div" },
    notice: { element: "p" },
    show: { element: "button" },
    summary: { element: "p" },
    steps: { element: "ol" },
    step: { element: "li" },
    row: { element: "div" },
    place: { element: "span" },
    label: { element: "span" },
    comment: { element: "button" },
    changes: { element: "p" },
    before: { element: "p" },
    whole: { element: "div" },
    answer: { element: "div" },
    count: { element: "p" },
    unsent: { element: "p" },
    choices: { element: "div" },
    choice: { element: "button" },
    lasting: { element: "span" },
  },
  props: { status: { type: planReviewStatuses, default: "open" } },
  needsApp: true,
  data: {
    title: { type: "string", required: true, holds: "What the plan is for" },
    versions: {
      type: "list",
      required: true,
      of: {
        version: { type: "number", required: true, holds: "The number of the version" },
        steps: {
          type: "list",
          required: true,
          of: {
            id: {
              type: "string",
              required: true,
              holds: "What tells the step apart. A step keeps it when it is reworded or moved",
            },
            label: { type: "string", required: true, holds: "What the step does" },
          },
          holds: "The steps, in order",
        },
      },
      holds: "The versions of the plan. The steps of a version never change",
    },
    comments: {
      type: "list",
      of: {
        id: { type: "string", required: true, holds: "What tells the comment apart" },
        author: { type: "string", required: true, holds: "The name of who wrote it" },
        body: { type: "string", required: true, holds: "The comment" },
        stepId: {
          type: "string",
          holds: "The step it is about. Leave out for a comment on the whole plan",
        },
        time: { type: "string", holds: "When it was written, as the reader should see it" },
        agent: { type: "boolean", holds: "Whether an agent wrote it" },
        quote: { type: "string", holds: "What the step said when the comment was written" },
        resolved: { type: "boolean", holds: "Whether it is dealt with, which folds it away" },
        outdated: { type: "boolean", holds: "Whether its step has changed since" },
        saving: { type: "boolean", holds: "Whether the app is still saving it" },
      },
      holds: "The comments, in the order to show them",
    },
    options: {
      type: "list",
      of: {
        id: { type: "string", required: true, holds: "What tells the answer apart" },
        label: { type: "string", required: true, holds: "The text of its button" },
        decision: {
          type: "option",
          options: ["approve", "deny", "revise"],
          required: true,
          holds: "What the answer means",
        },
        lasting: { type: "boolean", holds: "Whether it also counts for later requests" },
      },
      holds: "The answers the agent takes, in place of the usual three",
    },
    decision: {
      type: "option",
      options: ["approve", "deny", "revise"],
      holds: "The answer that was given, once the status is answered or failed",
    },
    seen: {
      type: "number",
      holds: "The last version the person saw before, which the changes are counted from",
    },
  },
  state: {
    shown: { type: "number", holds: "The version under review. The newest at first" },
  },
  other: {
    onAnswer:
      "Runs when the person approves, asks for changes or rejects, with the version, the decision and any note, option and comment ids; without it there is no way to answer",
    onAdd:
      "Adds the comment buttons and runs with a new comment, its version and its step, if it has one",
    onResolve: "Adds Resolve to each open comment and runs with its id",
    onReopen: "Adds Reopen to each resolved comment and runs with its id",
    onRetry:
      "Adds Send again while status is failed, in place of the answer buttons, and runs when it is pressed",
  },
  actions: {
    comment: {
      summary: "Adds a comment on a step or on the whole plan. Only a person can answer the plan",
      inputs: {
        body: { type: "string", required: true, holds: "The comment" },
        stepId: { type: "string", holds: "The step it is about" },
      },
      effect: "change",
    },
  },
  spoken: {
    "The answer is sent, fails to arrive, is withdrawn or expires": {
      says: { holds: "The status line" },
      priority: "next",
      level: "brief",
    },
    "A newer version arrives": { says: "planReview.newer", priority: "next", level: "brief" },
  },
  markup: {
    html: `<section class="culmen-plan-review" aria-labelledby="plan-review-title"><div class="culmen-plan-review__header"><p class="culmen-plan-review__title" id="plan-review-title">Add a region to every order</p><span class="culmen-plan-review__version">Version 2</span></div><p class="culmen-plan-review__status" role="status" tabindex="-1"></p><div class="culmen-plan-review__newer" role="status"></div><p class="culmen-plan-review__summary" tabindex="-1">Changes since version 1: 1 added, 1 removed, 1 reworded</p><ol class="culmen-plan-review__steps">${steps.join("")}</ol><div class="culmen-plan-review__whole"><div class="culmen-plan-review__row"><span class="culmen-plan-review__label">The whole plan</span>${button("comment", "ghost", "Comment", ' aria-label="Comment on the whole plan"')}</div>${threads(comment("Review agent", "Nothing tells the team when it fails.", byAgent))}</div><div class="culmen-plan-review__answer"><div class="culmen-field"><label class="culmen-field__label" id="plan-review-note-label" for="plan-review-note">Note to the agent</label><textarea class="culmen-text-area" data-size="sm" rows="2" id="plan-review-note" aria-labelledby="plan-review-note-label"></textarea></div><p class="culmen-plan-review__count" id="plan-review-count">2 open comments go with a request for changes.</p><div class="culmen-plan-review__choices">${button("choice", "solid", "Approve")}${button("choice", "outline", "Ask for changes", ' aria-describedby="plan-review-count"')}${button("choice", "ghost", "Reject")}</div></div></section>`,
    slots: {},
    attributes: { status: "data-status" },
  },
  dataAttributes: ["data-status", "data-changes", "data-shown"],
  cssVars: [
    "--culmen-plan-review-bg",
    "--culmen-plan-review-border",
    "--culmen-plan-review-gap",
    "--culmen-annotations-border",
    "--culmen-annotations-mark",
  ],
  keyboard: {
    Tab: "reach the comment button of each step, the note, then the answers",
    Enter: "press the focused button",
    "Ctrl+Enter / Cmd+Enter": "add the comment being written",
  },
  a11y: {
    role: "region",
    wcag: [
      "1.3.1",
      "1.4.1",
      "1.4.3",
      "1.4.10",
      "2.1.1",
      "2.4.3",
      "2.4.7",
      "2.5.8",
      "3.3.1",
      "3.3.4",
      "4.1.2",
      "4.1.3",
    ],
  },
  searchWords: ["approve plan"],
  useWhen: [
    "An agent proposes a plan and waits for a person before it starts",
    "The agent changes its plan after comments, and the person needs to see what is different",
  ],
  doNotUseWhen: [
    "Showing how far an agent has got with its steps: use Plan",
    "Asking permission for one action: use ApprovalRequest",
    "Commenting on a document or another text: use Annotations",
  ],
});
