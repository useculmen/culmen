import { defineSpec } from "../spec.ts";

const button = (variant: string, label: string, name?: string, note?: string) =>
  `<button class="culmen-button" data-variant="${variant}" data-size="sm" type="button"${name ? ` aria-label="${label}: ${name}"` : ""}${note ? ` aria-describedby="${note}"` : ""}><span class="culmen-button__label">${label}</span></button>`;

const change = (
  status: string,
  label: string,
  before: string,
  after: string,
  note: string,
  attributes = "",
) => {
  const id = `${label.toLowerCase()}-note`;
  const described = attributes && id;
  return `<li class="culmen-change-review__change" data-status="${status}"${attributes}><p class="culmen-change-review__label">${label}<span class="culmen-change-review__by">Planner</span></p><p class="culmen-change-review__values"><del class="culmen-change-review__before">${before}</del><ins class="culmen-change-review__after">${after}</ins></p>${note && `<p class="culmen-change-review__note" id="${id}">${note}</p>`}${status === "open" ? `<div class="culmen-change-review__actions">${button("ghost", "Undo", label, described)}${button("outline", "Keep", label, described)}</div>` : ""}</li>`;
};

export default defineSpec({
  name: "ChangeReview",
  category: "agents",
  status: "beta",
  since: "0.4",
  summary:
    "Lists the values an agent changed, each with the value before and after, so the person can keep or undo them one by one or all at once.",
  behavior: [
    "It shows the changes of agents only. What the person or the app changed is left out.",
    "A change that a newer value replaced has no buttons, because undoing it would do nothing.",
    "When a change cannot be saved, the reason is shown and announced, and the person can try again.",
    "Give `staged` a set of staged changes, such as `operator.changes`, in place of `changes`, `onKeep` and `onUndo`. The review then follows that set, keeps and undoes in it, and is on the page while an agent's change waits for the person. When the last one is gone it stays until the focus leaves it. The first change is announced too.",
    "A set of staged changes can say its values in words. For something an app keeps itself, such as the view of a grid, give its state a `text`. `gridViewText` makes one from the columns, so the view reads as its filters, sorting and groups.",
    "After a decision, focus moves to the same button of the next change.",
    "Agents that operate the page do not see it, so an agent cannot approve its own work.",
  ],
  parts: {
    root: { element: "section" },
    header: { element: "div" },
    title: { element: "p" },
    all: { element: "div" },
    problems: { element: "p" },
    changes: { element: "ul" },
    change: { element: "li" },
    label: { element: "p" },
    by: { element: "span" },
    values: { element: "p" },
    before: { element: "del" },
    after: { element: "ins" },
    note: { element: "p" },
    actions: { element: "div" },
  },
  props: {},
  other: {
    title: "Heading in place of the default, which counts the changes left to review",
    format: "Puts a before or after value in words; undefined keeps the default wording",
    staged:
      "A set of staged changes to follow, keep and undo in, in place of changes, onKeep and onUndo; the review shows only while an agent's change waits or has focus",
    changes: "The changes to list; only those made by an agent show",
    onKeep: "Runs when the person presses Keep or Keep all, with the ids of those changes",
    onUndo: "Runs when the person presses Undo or Undo all, with the ids of those changes",
  },
  spoken: {
    "The number of changes to review changes": {
      says: "changeReview.waiting",
      priority: "next",
      level: "brief",
    },
    "A change cannot be kept or undone": {
      says: "changeReview.problem",
      priority: "next",
      level: "brief",
    },
  },
  markup: {
    html: `<section class="culmen-change-review" tabindex="-1" aria-labelledby="change-review-title"><div class="culmen-change-review__header"><p class="culmen-change-review__title" id="change-review-title" role="status"></p><div class="culmen-change-review__all">${button("ghost", "Undo all")}${button("outline", "Keep all")}</div></div><p class="culmen-change-review__problems" role="status">Seats: The value is now 40.</p><ul class="culmen-change-review__changes">${change("open", "Project name", "Apollo", "Atlas", "")}${change("open", "Seats", "20", "60", "The value is now 40", ' data-problem=""')}${change("kept", "Active", "Off", "On", "Kept")}${change("undone", "Role", "Viewer", "Admin", "Undone")}</ul></section>`,
    slots: { title: ".culmen-change-review__title" },
    attributes: {},
  },
  dataAttributes: ["data-status", "data-problem"],
  cssVars: ["--culmen-change-review-border", "--culmen-change-review-bg"],
  keyboard: {
    Tab: "move between the buttons",
    "Enter / Space": "keep or undo the change, then move to the next one",
  },
  a11y: { role: "region", wcag: ["1.3.1", "1.4.1", "1.4.3", "2.1.1", "2.4.3", "4.1.2", "4.1.3"] },
  searchWords: ["accept changes", "review edits"],
  useWhen: [
    "An agent changed fields, cells or settings and the person should look the changes over",
    "Changes are held back until the person accepts them",
  ],
  doNotUseWhen: [
    "Showing the changed lines of a file: use DiffView",
    "Asking before an agent acts: use ApprovalRequest",
    "Offering to undo one thing the person just did: use Toast",
  ],
});
